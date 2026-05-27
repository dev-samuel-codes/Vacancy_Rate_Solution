import joblib
import pandas as pd

market_group = input("상권을 입력하세요: ")
market_name = input("상권 종류를 입력하세요: ")
building_type_label = input("상가 유형을 입력하세요: ")
business_type = input("업종을 입력하세요: ")

def predict_vancancy_3m(market_group, market_name, building_type_label, business_type):
    model = joblib.load("backend/models/model.pkl")
    preprocessor = joblib.load("backend/models/preprocessor.pkl")
    data = pd.read_csv("backend/data/vacancy_rate_model_reinforce_dataset.csv")

    matched = data[
        (data["market_name"] == market_name) &
        (data["market_group"] == market_group) &
        (data["building_type_label"] == building_type_label) &
        (data["business_type"] == business_type)
    ]

    latest_row = matched.sort_values("date").tail(1)

    x = latest_row.drop(columns=preprocessor["drop_columns"], errors="ignore")
    x = pd.get_dummies(x, columns=preprocessor["categorical_columns"], dtype=int)
    x = x.reindex(columns=preprocessor["columns"], fill_value=0)

    prediction = model.predict(x)[0]

    return prediction

prediction = predict_vancancy_3m(market_group, market_name, building_type_label, business_type)
print("3개월 뒤 예상 공실률:", prediction)