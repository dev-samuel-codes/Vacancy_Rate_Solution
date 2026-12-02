"""Predict the next Seoul district/industry closure adjustment from released history."""
from pathlib import Path

import numpy as np
import pandas as pd


STORE_COLUMNS = {
    "기준_년분기_코드": "source_quarter",
    "자치구_코드_명": "district",
    "서비스_업종_코드_명": "business_type",
    "전체_점포_수": "stores",
    "폐업_점포_수": "closures",
}
KEY = ["district", "business_type"]
OUTPUT = ["date", *KEY, "industry_adjustment_forecast"]


def _weighted_rates(history, weights):
    weighted = history[KEY].copy()
    weighted["stores"] = history["stores"].to_numpy() * weights
    weighted["closures"] = history["closures"].to_numpy() * weights
    local = weighted.groupby(KEY)[["stores", "closures"]].sum()
    district = local.groupby(level="district").sum()
    industry = local.groupby(level="business_type").sum()
    return (
        local,
        district["closures"] / district["stores"],
        industry["closures"] / industry["stores"],
        local["closures"].sum() / local["stores"].sum(),
    )


def _forecast_one(history, last_source_quarter):
    current = history.loc[history["source_quarter"] == last_source_quarter, KEY + ["stores"]].copy()
    age = last_source_quarter.ordinal - history["source_quarter"].astype("int64").to_numpy()
    # Weight recent observations and earlier observations in the quarter being forecast.
    next_quarter_weights = 0.5 ** (age / 2) * np.where(age % 4 == 3, 3, 1)
    _, district_rate, industry_rate, city_rate = _weighted_rates(history, next_quarter_weights)

    # A local multiplicative effect is estimated using more history, with a pooled prior.
    long, district_long, industry_long, city_long = _weighted_rates(history, 0.5 ** (age / 16))
    local = long.reindex(pd.MultiIndex.from_frame(current[KEY]))
    city_industry_long = current["business_type"].map(industry_long).to_numpy()
    district_base_long = current["district"].map(district_long).to_numpy()
    trailing_expected = local["stores"].to_numpy() * city_industry_long * district_base_long / max(city_long, 1e-12)
    prior_closures = 2000 * city_industry_long
    denom = trailing_expected + prior_closures
    local_factor = np.divide(local["closures"].to_numpy() + prior_closures, denom,
                             out=np.ones_like(denom), where=denom > 0)
    district_base = current["district"].map(district_rate).to_numpy()
    industry_base = current["business_type"].map(industry_rate).to_numpy()
    stores = current["stores"].to_numpy()
    expected_closures = stores * industry_base * district_base * local_factor / max(city_rate, 1e-12)
    # Closure counts are right-skewed, especially in small industries. A 1/3-store
    # median correction was selected using development quarters through 2024.
    central_closures = np.maximum(0.0, expected_closures - 1/3)
    current["industry_adjustment_forecast"] = 100 * (central_closures - stores * district_base) / (stores + 20)
    # A q-origin vacancy forecast has only q-1 Seoul source data and predicts q+1 vacancy.
    origin = last_source_quarter + 1
    current["date"] = origin.end_time.strftime("%Y-%m-%d")
    return current[OUTPUT]


def make_industry_forecasts(raw_store_csv: Path, end_origin=None):
    """Return origin-dated forecasts using only 서울시 source quarters strictly before each origin.

    `end_origin` is an optional quarter/date (e.g. "2024Q3"). The output's date
    is the vacancy forecast origin, and the adjustment applies to next quarter.
    """
    stores = pd.read_csv(raw_store_csv, encoding="cp949", usecols=STORE_COLUMNS.keys()).rename(columns=STORE_COLUMNS)
    code = stores["source_quarter"].astype(str)
    if not code.str.fullmatch(r"\d{4}[1-4]").all():
        raise ValueError("서울 점포자료의 분기 형식이 올바르지 않습니다.")
    stores["source_quarter"] = pd.PeriodIndex(code.str[:4] + "Q" + code.str[-1], freq="Q")
    if end_origin is not None:
        stores = stores.loc[stores["source_quarter"] < pd.Period(end_origin, freq="Q")].copy()
    stores["business_type"] = stores["business_type"].replace({"분식전문점": "분식"})
    if stores.duplicated(["source_quarter", *KEY]).any():
        raise ValueError("서울 점포자료에 중복된 분기·자치구·업종이 있습니다.")
    valid = stores["stores"].gt(0) & stores["closures"].between(0, stores["stores"])
    stores = stores.loc[valid].sort_values(["source_quarter", *KEY])
    frames = [
        _forecast_one(stores.loc[stores["source_quarter"] <= q], q)
        for q in stores["source_quarter"].unique()
    ]
    return pd.concat(frames, ignore_index=True) if frames else pd.DataFrame(columns=OUTPUT)
