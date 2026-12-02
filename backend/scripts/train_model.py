"""월별·분기별 관측치에서 정확히 3개월 뒤의 업종 보정 공실률을 학습합니다."""

import json
from pathlib import Path
from tempfile import TemporaryDirectory

import joblib
import numpy as np
import pandas as pd
import sklearn
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.metrics import mean_absolute_error, r2_score


BACKEND = Path(__file__).resolve().parents[1]
DATA_PATH = BACKEND / "data" / "vacancy_rate_model_reinforce_dataset.csv"
MODEL_DIR = BACKEND / "models"
CURRENT = "industry_adjusted_vacancy_rate"
TARGET_SOURCE = "target_industry_adjusted_vacancy_rate"
TARGET = "target_industry_adjusted_vacancy_rate_3m"
CATEGORIES = [
    "region", "district", "district_source", "geo_level", "market_group",
    "market_name", "building_type", "building_type_label", "business_type",
]
SERIES = ["market_group", "market_name", "building_type", "business_type"]
EXCLUDE = {
    "lag_3_month_rent_per_sqm", "rent_per_sqm_change_3m", "month_period",
    "date", "quarter_period", "monthly_augmentation_method",
    "industry_feature_geo_level", "industry_adjusted_vacancy_rate_method",
}
PARAMETERS = dict(learning_rate=0.05, max_iter=300, max_leaf_nodes=100, random_state=42)


def labeled_pairs(raw):
    data = raw.copy()
    data["date"] = pd.to_datetime(data["date"], errors="raise")
    if data[SERIES + ["date"]].isna().any().any():
        raise ValueError("상권 식별자나 기준일이 누락된 행이 있습니다.")
    data["_month"] = data["date"].dt.to_period("M")
    data["_quarter"] = data["date"].dt.to_period("Q")
    # 2024년 3분기에 개편된 조사상권은 같은 이름이라도 이전 표본과 잇지 않습니다.
    data["_reb_redesign"] = data["_quarter"] >= pd.Period("2024Q3")
    keys = SERIES + ["_reb_redesign"]
    if "survey_regime" in data:
        if data["survey_regime"].isna().any():
            raise ValueError("조사 체계 식별자가 누락되었습니다.")
        keys.append("survey_regime")
    if data.duplicated(keys + ["_month"]).any():
        raise ValueError("상권·건물 유형·업종 조합에 같은 달 관측치가 중복됩니다.")
    target_fields = {"date": "_target_date", TARGET_SOURCE: TARGET}
    if "vacancy_rate" in data:
        target_fields["vacancy_rate"] = "_future_market"
    targets = data[keys + ["_month", *target_fields]].rename(columns=target_fields)
    targets["_month"] -= 3
    # 월별 원본과 분기말 재구성 자료 모두에서 정확히 3개월 뒤 자료가 있을 때만 연결합니다.
    pairs = data.drop(columns=[TARGET], errors="ignore").merge(
        targets, on=keys + ["_month"], validate="one_to_one", how="inner"
    )
    pairs = pairs.dropna(subset=[CURRENT, TARGET]).sort_values(["date", *SERIES])
    return pairs


def labeled_splits(raw):
    pairs = labeled_pairs(raw)
    origin_year = pairs["date"].dt.year
    target_year = pairs["_target_date"].dt.year
    masks = {
        "train": (origin_year <= 2023) & (target_year <= 2023),
        "validation": (origin_year == 2024) & (target_year == 2024),
        "test": (origin_year >= 2025) & (target_year >= 2025),
    }
    splits = {name: pairs.loc[mask] for name, mask in masks.items()}
    if any(frame.empty for frame in splits.values()):
        raise ValueError("학습·검증·테스트에 각각 한 분기 뒤 정답이 필요합니다.")
    return splits


def numeric_features(train):
    return [
        name for name in train.select_dtypes(include=["number", "bool"])
        if name not in CATEGORIES and name not in EXCLUDE
        and not name.startswith(("_", "target_", "future_", "lead_"))
        and not name.endswith(("_source", "_source_statbl_id"))
    ]


def feature_frame(data, numeric, columns=None):
    frame = data[numeric + CATEGORIES].copy()
    frame[numeric] = frame[numeric].astype("float32")
    frame = pd.get_dummies(frame, columns=CATEGORIES, dtype=bool)
    if columns is not None:
        frame = frame.reindex(columns=columns, fill_value=False)
    return frame


def final_prediction(model, transform, x, current):
    predictions = model.predict(x)
    if transform == "change_from_current":
        predictions = predictions + current
    return np.clip(predictions, 0, 100)


def score(y, predictions):
    nonzero = y != 0
    return {
        "mae_pp": float(mean_absolute_error(y, predictions)),
        "r2": float(r2_score(y, predictions)) if len(y) > 1 else None,
        "nonzero_mape_pct": (
            float(np.mean(np.abs((y[nonzero] - predictions[nonzero]) / y[nonzero])) * 100)
            if nonzero.any() else None
        ),
    }


def main():
    raw = pd.read_csv(DATA_PATH, encoding="utf-8-sig", low_memory=False)
    if {"survey_regime", "industry_adjustment_pp", "quarter_of_year"} <= set(raw):
        # Direct script invocation also supports the project package used by saved models.
        import sys
        sys.path.insert(0, str(BACKEND.parent))
        from optimize_quarterly import train_quarterly
        train_quarterly(raw, BACKEND)
        return
    splits = labeled_splits(raw)
    train = splits["train"]
    numeric = numeric_features(train)
    x_train = feature_frame(train, numeric)
    columns = x_train.columns.tolist()
    x_val = feature_frame(splits["validation"], numeric, columns)
    y_train = train[TARGET].to_numpy()
    y_val = splits["validation"][TARGET].to_numpy()
    current_val = splits["validation"][CURRENT].to_numpy()

    models = {}
    validation_mae = {}
    for transform in ("identity", "change_from_current"):
        model = HistGradientBoostingRegressor(**PARAMETERS)
        target = y_train if transform == "identity" else y_train - train[CURRENT].to_numpy()
        model.fit(x_train, target)
        models[transform] = model
        pred = final_prediction(model, transform, x_val, current_val)
        validation_mae[transform] = float(mean_absolute_error(y_val, pred))

    chosen = min(validation_mae, key=validation_mae.get)
    model = models[chosen]
    metrics = {
        "sklearn_version": sklearn.__version__, "dataset_rows": len(raw),
        "feature_count": len(columns), "parameters": PARAMETERS, "selected_iterations": model.n_iter_,
        "target_transform": chosen, "validation_candidate_mae_pp": validation_mae, "splits": {},
    }
    # 테스트 데이터는 두 후보 중 하나를 검증 MAE로 결정한 후에만 평가합니다.
    for name, frame in splits.items():
        if name == "train":
            x = x_train
        elif name == "validation":
            x = x_val
        else:
            x = feature_frame(frame, numeric, columns)
        current = frame[CURRENT].to_numpy()
        actual = frame[TARGET].to_numpy()
        pred = final_prediction(model, chosen, x, current)
        metrics["splits"][name] = {
            "rows": len(frame), "origin_quarters": int(frame["_quarter"].nunique()),
            "origin_dates": sorted(frame.date.dt.strftime("%Y-%m-%d").unique().tolist()),
            "target_dates": sorted(frame["_target_date"].dt.strftime("%Y-%m-%d").unique().tolist()),
            "nonzero_targets": int(np.count_nonzero(actual)),
            "model": score(actual, pred), "persistence": score(actual, current),
        }

    prep = {
        "columns": columns, "categorical_columns": CATEGORIES, "numeric_columns": numeric,
        "drop_columns": [col for col in raw if col not in numeric + CATEGORIES],
        "target_column": TARGET, "target_source_column": TARGET_SOURCE,
        "prediction_mode": "industry_adjusted_direct", "target_transform": chosen,
    }
    report = json.dumps(metrics, ensure_ascii=False, indent=2, allow_nan=False)
    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=MODEL_DIR) as tmp:
        staging = Path(tmp)
        joblib.dump(model, staging / "model.pkl")
        joblib.dump(prep, staging / "preprocessor.pkl")
        (staging / "metrics.json").write_text(report + "\n", encoding="utf-8")
        for name in ("model.pkl", "preprocessor.pkl", "metrics.json"):
            (staging / name).replace(MODEL_DIR / name)
    print(report)


if __name__ == "__main__":
    main()
