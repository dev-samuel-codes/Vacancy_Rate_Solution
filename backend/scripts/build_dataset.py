"""공식 분기 자료로 동네채움의 업종 보정 공실률 대리지표를 재구성한다."""
from pathlib import Path

import pandas as pd

from reb_source import load_reb
from seoul_source import load_seoul


DATA = Path(__file__).resolve().parents[1] / "data"
KEY = ["market_group", "market_name", "building_type", "survey_regime"]
PRIOR_STORES = 20


def add_lags(frame, keys, column, offsets):
    """실제 과거 분기의 값만 붙인다. 누락 분기나 표본 개편을 건너뛰지 않는다."""
    for quarters in offsets:
        previous = frame[keys + ["quarter", column]].copy()
        previous["quarter"] += quarters
        lag = f"{column}_lag_{quarters * 3}m"
        previous = previous.rename(columns={column: lag})
        frame = frame.merge(previous, on=keys + ["quarter"], how="left", validate="one_to_one")
        frame[f"{column}_change_{quarters * 3}m"] = frame[column] - frame[lag]
    return frame


def build_dataset(data_dir):
    market = load_reb(data_dir)
    # 조사 표본 개편 전·후의 관측을 같은 시계열로 연결하지 않는다.
    breaks = ["2022Q1", "2024Q3", "2026Q3"]
    market["survey_regime"] = sum((market["quarter"] >= pd.Period(q)).astype(int) for q in breaks)
    # 서비스와 프런트가 사용하는 월 임대료 단위는 천원/㎡.
    market["monthly_rent_per_sqm"] /= 1000
    market = add_lags(market, KEY, "vacancy_rate", [1, 4])
    market = add_lags(market, KEY, "monthly_rent_per_sqm", [1, 4])
    mapping = pd.read_csv(Path(__file__).with_name("market_districts.csv"), usecols=["market_name", "district"])
    market = market.merge(mapping, on="market_name", validate="many_to_one", how="left")
    if market["district"].isna().any():
        raise ValueError("대표 자치구 누락: " + ", ".join(market.loc[market.district.isna(), "market_name"].unique()))
    stores = load_seoul(data_dir)
    count = stores["industry_store_count"]
    closures = stores["industry_closures"]
    # 분모가 없거나 건수가 분모를 넘은 경우 보정 타깃을 정의할 수 없다.
    stores = stores.loc[count.gt(0) & closures.between(0, count)].copy()
    group = stores.groupby(["quarter", "district"])
    stores["current_sbiz_store_count_total"] = group["industry_store_count"].transform("sum")
    district_rate = group["industry_closures"].transform("sum") / stores["current_sbiz_store_count_total"]
    n = stores["industry_store_count"]
    c = stores["industry_closures"]
    stores["industry_prev_closure_frequency"] = c / n
    stores["district_closure_frequency"] = district_rate
    # 소수 점포 업종에는 같은 구 평균 폐업률(점포 20개 상당)을 반영한다.
    stores["industry_adjustment_pp"] = 100 * (c - n * district_rate) / (n + PRIOR_STORES)
    stores = stores.rename(columns={"industry_store_count": "industry_current_sbiz_store_count"})
    if "분식" not in set(stores["business_type"]):
        stores["business_type"] = stores["business_type"].replace({"분식전문점": "분식"})
    # 서울시 자료는 한 분기 뒤에 사용한다. 조사분기 q에는 q-1 지표만 입력한다.
    stores["quarter"] += 1
    frame = market.merge(stores, on=["quarter", "district"], how="inner", validate="many_to_many")
    unique = KEY + ["quarter", "business_type"]
    if frame.empty or frame.duplicated(unique).any():
        raise ValueError("분기별 상권·유형·업종의 식별자를 확인하세요.")
    frame["industry_adjusted_vacancy_rate"] = (frame["vacancy_rate"] + frame["industry_adjustment_pp"]).clip(0, 100)
    frame = add_lags(frame, KEY + ["business_type"], "industry_adjusted_vacancy_rate", [1, 4])
    frame["target_industry_adjusted_vacancy_rate"] = frame["industry_adjusted_vacancy_rate"]
    frame["region"] = "서울"
    frame["district_source"] = "상권경계 최대 면적 자치구"
    frame["geo_level"] = "상권"
    frame["target_data_source"] = "한국부동산원 상권 공실률과 서울시 전분기 자치구 업종 폐업률로 재구성한 추정치"
    frame["year"] = frame["quarter"].dt.year
    frame["quarter_of_year"] = frame["quarter"].dt.quarter
    frame["date"] = frame["quarter"].dt.to_timestamp(how="end").dt.strftime("%Y-%m-%d")
    return frame.drop(columns=["quarter", "reb_market_code"]).sort_values(["date", "market_group", "market_name", "building_type", "business_type"])


if __name__ == "__main__":
    import sys
    sys.path.insert(0, str(DATA.parents[1]))
    from forecast_inputs import prepare_forecast_inputs
    panel = prepare_forecast_inputs(build_dataset(DATA), DATA)
    destination = DATA / "vacancy_rate_model_reinforce_dataset.csv"
    # 원본 조회 정밀도를 소수점 이하 8자리까지 보존한다.
    panel.to_csv(destination, index=False, float_format="%.8f")
    print(f"{destination}: {len(panel):,}행, {panel.date.min()} ~ {panel.date.max()}")
