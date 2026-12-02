"""Estimate a small correction to the structural quarter-ahead forecast."""
import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingRegressor


def _design(rows):
    s = rows["industry_current_sbiz_store_count"]
    v = rows["vacancy_rate"]
    a = rows["industry_adjustment_forecast"]
    x = pd.DataFrame(index=rows.index)
    x["vacancy"] = v
    x["anchor"] = v + a
    x["adjustment"] = a
    x["adjustment_diff"] = rows["industry_adjustment_pp"] - a
    x["local_rate"] = rows["industry_prev_closure_frequency"]
    x["district_rate"] = rows["district_closure_frequency"]
    x["headroom"] = (s + 20) * a / 100 + s * rows["district_closure_frequency"]
    x["log_exposure"] = np.log1p(s)
    x["last_change"] = rows["vacancy_rate_change_3m"]
    x["annual_change"] = rows["vacancy_rate_change_12m"]
    x["rent_change"] = rows["monthly_rent_per_sqm_change_3m"]
    x["opening"] = rows["industry_opening_rate_pct"]
    x["season"] = rows["quarter_of_year"]
    x["small"] = rows["building_type"].eq("small")
    x["collective"] = rows["building_type"].eq("collective")
    return x.astype("float32")


def fit_residual(rows, target, variant="mae"):
    """Fit only on exact one-quarter pairs whose outcome is already available."""
    rng = np.random.default_rng(5641)
    index = np.sort(rng.choice(len(rows), min(60000, len(rows)), replace=False))
    sample = rows.iloc[index]
    x = _design(sample)
    anchor = np.clip(sample["vacancy_rate"].to_numpy() + sample["industry_adjustment_forecast"].to_numpy(), 0, 100)
    residual = np.asarray(target)[index] - anchor
    if variant == "bounded_mean":
        residual = np.clip(residual, -3, 3)
    loss = "absolute_error" if variant == "mae" else "squared_error"
    model = HistGradientBoostingRegressor(
        loss=loss, learning_rate=0.055, max_iter=90, max_depth=3, max_leaf_nodes=8,
        max_bins=48, min_samples_leaf=180, l2_regularization=15,
        early_stopping=False, random_state=5641,
    )
    return model.fit(x, residual)


def predict_residual(model, rows):
    """Return the additive correction to clip(vacancy + adjustment, 0, 100)."""
    return model.predict(_design(rows))
