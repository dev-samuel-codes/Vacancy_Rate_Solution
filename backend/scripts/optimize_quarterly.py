"""Select a quarterly vacancy model on rolling historical origins, then evaluate it."""
import itertools
import json
from pathlib import Path
from tempfile import TemporaryDirectory

import joblib
import numpy as np
import pandas as pd
import sklearn

from backend.app.component_residual import fit_residual, predict_residual
from backend.app.direct_forecast import fit_direct, predict_direct
from backend.app.market_forecast import ROW_KEY, fit_market, predict_market
from backend.app.quarterly_forecast import QuarterlyVacancyForecast, combine
from forecast_inputs import prepare_forecast_inputs
from history_source import load_market_history
from train_model import CATEGORIES, CURRENT, TARGET, TARGET_SOURCE, feature_frame, final_prediction, labeled_pairs, score


CUTOFF = pd.Timestamp("2024-12-31")
ADJUSTMENT = "industry_adjustment_forecast"
# Fractions of the learned market change, structural residual, and direct forecast.
MARKET_WEIGHTS = (0.0, 0.125, 0.25, 0.5, 1.0)
RESIDUAL_WEIGHTS = (0.0, 0.25, 0.5, 1.0)
DIRECT_WEIGHTS = (0.0, 0.25, 0.5, 0.75, 1.0)


def describe(actual, prediction):
    result = score(actual, prediction)
    error = np.abs(actual - prediction)
    result["rmse_pp"] = float(np.sqrt(np.mean(error ** 2)))
    result["hit_rate_pct"] = {str(t): float(100 * (error <= t).mean()) for t in (0.5, 1, 2, 3)}
    return result


def fit_parts(history, pairs, older_markets, weights=None):
    include = (True, True, True) if weights is None else tuple(w != 0 for w in weights)
    market_rows = pairs.drop_duplicates(ROW_KEY)
    market = fit_market(market_rows, market_rows["_future_market"], older_markets) if include[0] else None
    residual = fit_residual(pairs, pairs[TARGET].to_numpy()) if include[1] else None
    direct = fit_direct(history) if include[2] else None
    return market, residual, direct


def develop(raw, data_dir):
    raw = raw.loc[pd.to_datetime(raw["date"]) <= CUTOFF].copy()
    history = prepare_forecast_inputs(raw, data_dir)
    dates = pd.to_datetime(history["date"])
    pairs = labeled_pairs(history)
    earlier = load_market_history(data_dir)
    outputs = []
    for target_date, val in pairs.loc[pairs["_target_date"].dt.year >= 2023].groupby("_target_date"):
        origin = val["date"].max()
        if val["date"].min() != origin:
            raise ValueError("여러 예측 기준일이 한 검증 폴드에 포함되었습니다.")
        train = pairs.loc[pairs["_target_date"] <= origin]
        market, residual, direct = fit_parts(history.loc[dates <= origin], train, earlier)
        outputs.append(pd.DataFrame({
            "target_date": target_date, "actual": val[TARGET].to_numpy(), "current": val[CURRENT].to_numpy(),
            "base": val["vacancy_rate"].to_numpy(), "market": predict_market(market, val, weight=1),
            "adjustment": val[ADJUSTMENT].to_numpy(), "residual": predict_residual(residual, val),
            "direct": predict_direct(direct, val),
        }))
    if len(outputs) < 2:
        raise ValueError("비교 가능한 과거 검증 분기가 부족합니다.")
    grid = []
    for wm, wr, wd in itertools.product(MARKET_WEIGHTS, RESIDUAL_WEIGHTS, DIRECT_WEIGHTS):
        if wd == 1 and (wm or wr):
            continue
        fold_mae, fold_rmse, fold_hit = [], [], []
        for f in outputs:
            predicted = combine(f.base, f.market, f.adjustment, f.residual, f.direct, wm, wr, wd)
            error = np.abs(f.actual - predicted)
            fold_mae.append(error.mean())
            fold_rmse.append(np.sqrt(np.mean(error ** 2)))
            fold_hit.append(100 * (error <= 2).mean())
        grid.append({"weights": [wm, wr, wd], "mean_quarter_mae": float(np.mean(fold_mae)),
                     "mean_quarter_rmse": float(np.mean(fold_rmse)), "mean_quarter_hit_2pct": float(np.mean(fold_hit))})
    # Equal weight per quarter. Within 0.003 percentage points of best MAE, prefer smaller large errors.
    best_mae = min(r["mean_quarter_mae"] for r in grid)
    shortlist = [r for r in grid if r["mean_quarter_mae"] <= best_mae + 0.003]
    winner = min(shortlist, key=lambda r: (r["mean_quarter_rmse"], r["mean_quarter_mae"]))
    weights = winner["weights"]
    combined = pd.concat(outputs, ignore_index=True)
    yh = combine(combined.base, combined.market, combined.adjustment, combined.residual, combined.direct, *weights)
    market, residual, direct = fit_parts(history, pairs, earlier, weights)
    model = QuarterlyVacancyForecast(market, residual, direct, *weights)
    report = {
        "candidate_count": len(grid), "weights_order": ["market_change", "structural_residual", "direct"],
        "selected": winner, "candidates": grid, "labeled_training_rows": len(pairs),
        "earlier_market_observations": len(earlier), "fit_target_cutoff": str(CUTOFF.date()),
        "rolling_validation": {
            "target_dates": sorted(combined.target_date.dt.strftime("%Y-%m-%d").unique()),
            "rows": len(combined), "model": describe(combined.actual.to_numpy(), np.asarray(yh)),
            "persistence": describe(combined.actual.to_numpy(), combined.current.to_numpy()),
        },
    }
    return model, report


def evaluate_frozen(model, full, backend):
    test = labeled_pairs(full.loc[pd.to_datetime(full["date"]).dt.year >= 2025])
    actual = test[TARGET].to_numpy()
    predictions = model.predict(test)
    current = test[CURRENT].to_numpy()
    predictions_by_method = {"model": predictions, "persistence": current}
    model_path = backend / "models" / "model.pkl"
    prep_path = backend / "models" / "preprocessor.pkl"
    if model_path.exists() and prep_path.exists():
        previous_prep = joblib.load(prep_path)
        if previous_prep.get("target_transform") == "change_from_current" and "numeric_columns" in previous_prep:
            previous = joblib.load(model_path)
            x = feature_frame(test, previous_prep["numeric_columns"], previous_prep["columns"])
            predictions_by_method["previous_model"] = final_prediction(previous, "change_from_current", x, current)
    by_quarter = []
    for target, idx in test.groupby("_target_date").indices.items():
        by_quarter.append({"target_date": str(target.date()), "rows": len(idx),
                           **{name: describe(actual[idx], pred[idx]) for name, pred in predictions_by_method.items()}})
    return {
        "rows": len(actual), "origin_quarters": len(by_quarter),
        "origin_dates": sorted(test.date.dt.strftime("%Y-%m-%d").unique()),
        "target_dates": [r["target_date"] for r in by_quarter], "by_quarter": by_quarter,
        **{name: describe(actual, pred) for name, pred in predictions_by_method.items()},
    }


def train_quarterly(raw, backend):
    backend = Path(backend)
    data_dir = backend / "data"
    model, selection = develop(raw, data_dir)
    print("선택 고정 (2024년까지)", json.dumps(selection["selected"]), flush=True)
    full = prepare_forecast_inputs(raw, data_dir)
    results = evaluate_frozen(model, full, backend)
    report = {
        "model_family": "quarterly_component_ensemble", "sklearn_version": sklearn.__version__,
        "dataset_rows": len(full), "selection": selection,
        "splits": {"validation": selection["rolling_validation"], "test": results},
    }
    # A raw-panel estimator receives the same dated columns in training, batch, and single-row service calls.
    cols = [c for c in full if c in CATEGORIES or c == "date" or
            (pd.api.types.is_numeric_dtype(full[c]) and not c.startswith(("target_", "_")))]
    prep = {"input_kind": "raw_panel", "prediction_mode": "industry_adjusted_direct", "target_transform": "identity",
            "columns": cols, "numeric_columns": [c for c in cols if c not in CATEGORIES and c != "date"],
            "categorical_columns": CATEGORIES, "target_column": TARGET, "target_source_column": TARGET_SOURCE}
    model.preprocessing_ = prep
    model_dir = backend / "models"
    model_dir.mkdir(exist_ok=True, parents=True)
    with TemporaryDirectory(dir=model_dir) as tmp:
        tmp = Path(tmp)
        joblib.dump(model, tmp / "model.pkl", compress=3)
        joblib.dump(prep, tmp / "preprocessor.pkl")
        (tmp / "metrics.json").write_text(json.dumps(report, indent=2, ensure_ascii=False, allow_nan=False) + "\n")
        datum = "vacancy_rate_model_reinforce_dataset.csv"
        full.to_csv(tmp / datum, index=False, float_format="%.8f")
        (tmp / datum).replace(data_dir / datum)
        for name in ("model.pkl", "preprocessor.pkl", "metrics.json"):
            (tmp / name).replace(model_dir / name)
    print(json.dumps({k: v for k, v in results.items() if k != "by_quarter"}, indent=2, ensure_ascii=False))
