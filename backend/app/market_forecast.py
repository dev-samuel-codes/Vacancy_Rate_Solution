"""Forecast the REB market/building vacancy component before the industry adjustment."""
import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingRegressor


SERIES = ["market_group", "market_name", "building_type", "survey_regime"]
ROW_KEY = SERIES + ["date"]
BASE = ["vacancy_rate", "monthly_rent_per_sqm"]
LAGS = [f"{name}_lag_{months}m" for months in (3, 12) for name in BASE]


def _market_features(rows):
    vacancy = rows["vacancy_rate"].to_numpy()
    features = pd.DataFrame({"vacancy": vacancy})
    rent = np.log1p(rows["monthly_rent_per_sqm"].to_numpy())
    for months in (3, 12):
        prev = rows[f"vacancy_rate_lag_{months}m"].to_numpy()
        features[f"change_{months}"] = vacancy - prev
        features[f"previous_{months}"] = prev
        features[f"abs_change_{months}"] = np.abs(vacancy - prev)
        features[f"rent_change_{months}"] = rent - np.log1p(rows[f"monthly_rent_per_sqm_lag_{months}m"].to_numpy())
    features["rent"] = rent
    features["quarter"] = pd.to_datetime(rows["date"]).dt.quarter.to_numpy()
    categories = pd.get_dummies(rows[["building_type", "market_group"]].reset_index(drop=True), dtype=float)
    return pd.concat([features, categories], axis=1)


def _historical_pairs(history_rows, train):
    history = history_rows[SERIES + ["date"] + BASE].copy()
    history["date"] = pd.to_datetime(history["date"])
    # Only add older observations. The caller supplies subsequent labels separately.
    history = history.loc[history.date < train.date.min()].drop_duplicates(ROW_KEY)
    history["quarter"] = history.date.dt.to_period("Q")
    key = SERIES + ["quarter"]
    for steps in (1, 4):
        past = history[key + BASE].copy()
        past["quarter"] += steps
        past = past.rename(columns={col: f"{col}_lag_{3 * steps}m" for col in BASE})
        history = history.merge(past, on=key, how="left", validate="one_to_one")
    # Include the first newer quarter to label the immediately preceding old origin.
    observed = pd.concat([history[ROW_KEY + ["vacancy_rate"]], train[ROW_KEY + ["vacancy_rate"]]])
    observed["quarter"] = observed.date.dt.to_period("Q") - 1
    lookup = observed[key + ["vacancy_rate"]].rename(columns={"vacancy_rate": "_next"})
    return history.merge(lookup, on=key, validate="one_to_one")


def fit_market(train_rows, next_vacancy, history_rows=None):
    """Fit on next-quarter labels available by the forecast origin.

    train_rows can contain repeated rows per industry; next_vacancy must be the
    corresponding *unadjusted* next-quarter vacancy, in percentage points.
    Optional history_rows are raw earlier REB market-quarter observations.
    """
    train = train_rows[ROW_KEY + BASE + LAGS].copy()
    train["date"] = pd.to_datetime(train["date"])
    train["_next"] = np.asarray(next_vacancy, dtype=float)
    train = train.dropna(subset=["vacancy_rate", "_next"]).drop_duplicates(ROW_KEY)
    if history_rows is not None and len(history_rows):
        train = pd.concat([_historical_pairs(history_rows, train), train], ignore_index=True)
    train = train.sort_values(["date", "market_group", "market_name", "building_type"]).reset_index(drop=True)
    x = _market_features(train)
    delta = train["_next"] - train["vacancy_rate"]
    estimator = HistGradientBoostingRegressor(
        loss="squared_error", learning_rate=0.05, max_iter=75, max_leaf_nodes=7,
        min_samples_leaf=60, l2_regularization=8, early_stopping=False, random_state=42,
    )
    estimator.fit(x, delta)
    return {"estimator": estimator, "columns": x.columns.tolist()}


def predict_market(model, rows, weight=0.25):
    """Return forecast of market vacancy in original row order, per 100 units."""
    if rows.empty:
        return np.empty(0, dtype=float)
    if weight == 0:
        return rows["vacancy_rate"].to_numpy(copy=True)
    keys = pd.MultiIndex.from_frame(rows[ROW_KEY])
    codes, _ = pd.factorize(keys, sort=False)
    unique = rows.loc[~keys.duplicated()]
    x = _market_features(unique).reindex(columns=model["columns"], fill_value=0)
    change = model["estimator"].predict(x)
    # NaN changes at a survey redesign are handled directly by the HGB trees.
    level = unique["vacancy_rate"].to_numpy() + weight * change
    return np.clip(level, 0, 100)[codes]
