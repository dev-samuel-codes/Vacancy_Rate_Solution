import joblib
import pandas as pd
import matplotlib.pyplot as plt

from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.metrics import mean_absolute_error, r2_score

# 파일 불러오기
data = pd.read_csv("backend/data/vacancy_rate_model_reinforce_dataset.csv")


def nonzero_mape(y_true, y_pred):
    mask = y_true != 0
    if not mask.any():
        return float("nan")
    return (abs((y_true[mask] - y_pred[mask]) / y_true[mask])).mean()

# 특성값과 타깃값 설정
# 현재 업종 보정 공실률은 피처로 사용하고, 3개월 뒤 업종 보정 공실률만 타깃으로 학습한다.
target_source_column = "target_industry_adjusted_vacancy_rate"
target_column = "target_industry_adjusted_vacancy_rate_3m"
drop_columns = [
    # 임대료 변화량 관련 컬럼
    "lag_3_month_rent_per_sqm",
    "rent_per_sqm_change_3m",

    # 날짜 문자열 및 기간 컬럼
    "month_period",
    "date",
    "quarter_period",

    # 데이터 출처 관련 컬럼
    "vacancy_source_statbl_id",
    "monthly_rent_per_sqm_source_statbl_id",
    "rent_price_index_source_statbl_id",
    "target_data_source",
    "monthly_augmentation_method",
    "project_feature_source",

    # 정답성 컬럼
    "target_vacancy_rate",
    "target_vacancy_rate_3m",
    "target_industry_adjusted_vacancy_rate",
    "target_industry_adjusted_vacancy_rate_3m",

    # 데이터 출처 관련 컬럼
    "industry_feature_source",
    "industry_feature_geo_level",
    "industry_adjusted_vacancy_rate_source",
    "industry_adjusted_vacancy_rate_method",

    # 새 타깃 컬럼
    target_column,
]

# 3개월 뒤 미래예측 타깃값 설정
data = data.sort_values(["market_name", "building_type", "business_type", "date"])
data[target_column] = (
    data.groupby(["market_name", "building_type", "business_type"])[target_source_column]
    .shift(-3)
)

# NaN 값 제거
data = data.dropna(subset=[target_column, "industry_adjusted_vacancy_rate"])

categorical_columns = [
    "region",
    "district",
    "district_source",
    "geo_level",
    "market_group",
    "market_name",
    "building_type",
    "building_type_label",
    "business_type"
]

# 훈련데이터와 테스트데이터 분리
train_data = data[data["year"] <= 2023]
val_data = data[data["year"] == 2024]
test_data = data[data["year"] >= 2025]



# 데이터 필터(특성값과 타깃값 세부설정)
x_train = train_data.drop(columns=drop_columns, errors="ignore")
y_train = train_data[target_column]
x_val = val_data.drop(columns=drop_columns, errors="ignore")
y_val = val_data[target_column]
x_test = test_data.drop(columns=drop_columns, errors="ignore")
y_test = test_data[target_column]

# 문자열을 더미 데이터로 변환
x_train = pd.get_dummies(x_train, columns=categorical_columns, dtype=int)
x_val = pd.get_dummies(x_val, columns=categorical_columns, dtype=int)
x_test = pd.get_dummies(x_test, columns=categorical_columns, dtype=int)
x_val = x_val.reindex(columns=x_train.columns, fill_value=0)
x_test = x_test.reindex(columns=x_train.columns, fill_value=0)

# 공실률 예측 회귀 모델 학습
def vacancy_model(x_train, y_train, x_test, y_test, x_val, y_val, columns):
    model = HistGradientBoostingRegressor(
        learning_rate=0.05,
        max_iter=300,
        max_leaf_nodes=100,
        random_state=42
    )

    model.fit(x_train, y_train)

    train_pred = model.predict(x_train)
    val_pred = model.predict(x_val)
    test_pred = model.predict(x_test)

    print("\n\n==================================")
    print("train score")
    print("MAE: ", mean_absolute_error(y_train, train_pred))
    print("MAPE(nonzero):", nonzero_mape(y_train, train_pred))
    print("R2: ", r2_score(y_train, train_pred))
    print("==================================\n")
    
    print("==================================")
    print("val score")
    print("MAE:", mean_absolute_error(y_val, val_pred))
    print("MAPE(nonzero):", nonzero_mape(y_val, val_pred))
    print("R2:", r2_score(y_val, val_pred))
    print("==================================\n")

    print("==================================")
    print("test score")
    print("테스트 MAE:", mean_absolute_error(y_test, test_pred))
    print("테스트 MAPE(nonzero):", nonzero_mape(y_test, test_pred))
    print("테스트 R2:", r2_score(y_test, test_pred))
    print("=================================")

    # 학습 모델 저장
    joblib.dump(model, "backend/models/model.pkl")
    joblib.dump(
        {
            "columns": columns,
            "drop_columns": drop_columns,
            "categorical_columns": categorical_columns,
            "target_column": target_column,
            "target_source_column": target_source_column,
            "prediction_mode": "industry_adjusted_direct",
        },
       "backend/models/preprocessor.pkl"
    )

vacancy_model(x_train, y_train, x_test, y_test, x_val, y_val, x_train.columns.tolist())

# 그래프로 확인
def display(x_train, y_train, x_val, y_val, x_test, y_test):
    model = joblib.load("backend/models/model.pkl")

    train_pred = model.predict(x_train)
    val_pred = model.predict(x_val)
    test_pred = model.predict(x_test)

    plt.figure(figsize=(8, 6))

    plt.scatter(y_train, train_pred, alpha=0.2, label="Train")
    plt.scatter(y_val, val_pred, alpha=0.3, label="Validation")
    plt.scatter(y_test, test_pred, alpha=0.3, label="Test")

    min_value = min(y_train.min(), y_val.min(), y_test.min())
    max_value = max(y_train.max(), y_val.max(), y_test.max())

    plt.plot([min_value, max_value], [min_value, max_value], color="red")

    plt.xlabel("Actual Vacancy Rate")
    plt.ylabel("Predicted Vacancy Rate")
    plt.title("Actual vs Predicted Vacancy Rate")
    plt.legend()
    plt.show()

display(x_train, y_train, x_val, y_val, x_test, y_test)
