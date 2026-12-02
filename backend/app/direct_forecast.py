"""동네채움의 과거·현재 분기로 만든 분해형 기준선과 소형 잔차 회귀."""

import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingRegressor


ID = ["market_group", "market_name", "building_type", "business_type", "survey_regime"]
MARKET = ["market_group", "market_name", "building_type", "survey_regime"]
ADJ = "industry_adjustment_pp"
BASE = "vacancy_rate"
CURRENT = "industry_adjusted_vacancy_rate"
STORES = "industry_current_sbiz_store_count"
F = [
    "d_ind_ewm",
    "d_ind_mean",
    "d_ind_cross",
    "d_ind_season",
    "d_market_med",
    "d_market_mean",
    "d_market_ma3",
    "d_market_trend",
    "d_cross_market_trend",
    "d_sector_trend",
    "d_ind_histmed",
    "d_ind_med4",
    "d_ind_citymean",
    "d_ind_cityseason",
    "d_min_close",
    "d_typetrend",
    "d_market_abschg",
    "d_ind_absdiff",
    "d_ind_crossmed",
    "d_ind_local_prior",
]


def enrich_direct(panel):
    """관측 시점까지의 자료로 각 행을 보강한다. 삭제한 분기/개편을 가로지르는 시장 기준선은 쓰지 않는다."""
    raw = panel.copy()
    raw["d_q"] = pd.PeriodIndex(pd.to_datetime(raw["date"]), freq="Q").asi8
    if all(f in raw for f in F):
        return raw

    store_key = ["district", "business_type"]
    store = (
        raw[["d_q", *store_key, ADJ, STORES, "district_closure_frequency"]]
        .drop_duplicates()
        .sort_values("d_q")
    )
    if store.duplicated(["d_q", *store_key]).any():
        raise ValueError("구·업종·관측분기 내의 업종 보정량이 서로 다릅니다.")
    g = store.groupby(store_key, sort=False)[ADJ]
    store["d_ind_ewm"] = g.transform(lambda x: x.ewm(alpha=0.3, adjust=False).mean())
    store["d_ind_mean"] = g.transform(lambda x: x.expanding().mean())
    store["d_ind_histmed"] = g.transform(lambda x: x.expanding().median())
    store["d_ind_med4"] = g.transform(lambda x: x.rolling(4, min_periods=1).median())
    store["d_ind_absdiff"] = g.transform(
        lambda x: x.diff().abs().expanding().mean()
    ).fillna(0)
    store["d_min_close"] = (
        -100 * store[STORES] * store.district_closure_frequency / (store[STORES] + 20)
    )
    store["d_ind_cross"] = store.groupby(["business_type", "d_q"], sort=False)[
        ADJ
    ].transform("median")
    store["d_ind_season"] = store.groupby([*store_key, store.d_q % 4], sort=False)[
        ADJ
    ].transform(lambda s: s.expanding().mean())
    city = (
        store[["d_q", "business_type", "d_ind_cross"]]
        .drop_duplicates()
        .sort_values("d_q")
    )
    city["d_ind_citymean"] = city.groupby("business_type").d_ind_cross.transform(
        lambda x: x.ewm(alpha=0.25, adjust=False).mean()
    )
    city["d_ind_cityseason"] = city.groupby(
        ["business_type", city.d_q % 4]
    ).d_ind_cross.transform(lambda x: x.expanding().mean())
    cityseason = city[["d_q", "business_type", "d_ind_cityseason"]].copy()
    cityseason["d_q"] += 3
    city = city.drop(columns="d_ind_cityseason").merge(
        cityseason, on=["d_q", "business_type"], how="left"
    )
    city["d_ind_cityseason"] = city.d_ind_cityseason.fillna(city.d_ind_citymean)
    store = store.merge(
        city.drop(columns="d_ind_cross"),
        on=["d_q", "business_type"],
        validate="many_to_one",
    )
    store["d_ind_crossmed"] = store.groupby(
        ["business_type", "d_q"]
    ).d_ind_histmed.transform("median")
    store["d_ind_local_prior"] = (
        store.d_ind_cityseason + store.d_ind_mean - store.d_ind_citymean
    )
    next_quarter_season = store[["d_q", *store_key, "d_ind_season"]].copy()
    next_quarter_season["d_q"] += 3
    store = store.drop(columns="d_ind_season").merge(
        next_quarter_season, on=["d_q", *store_key], how="left", validate="one_to_one"
    )
    store["d_ind_season"] = store.d_ind_season.fillna(store.d_ind_mean)
    raw = raw.merge(
        store.drop(columns=[ADJ, STORES, "district_closure_frequency"]),
        on=["d_q", *store_key],
        how="left",
        validate="many_to_one",
    )

    market = (
        raw[["d_q", *MARKET, BASE, "vacancy_rate_change_3m"]]
        .drop_duplicates()
        .sort_values("d_q")
    )
    g = market.groupby(MARKET, sort=False)[BASE]
    market["d_market_med"] = g.transform(lambda x: x.expanding().median())
    market["d_market_mean"] = g.transform(lambda x: x.expanding().mean())
    market["d_market_ma3"] = g.transform(lambda x: x.rolling(3, min_periods=1).median())
    market["d_market_trend"] = market.vacancy_rate_change_3m.fillna(0)
    market["d_cross_market_trend"] = market.groupby(
        ["d_q", "building_type"]
    ).d_market_trend.transform("median")
    market["d_sector_trend"] = market.groupby(
        ["d_q", "building_type", "market_group"]
    ).d_market_trend.transform("median")
    market["d_typetrend"] = market.groupby(
        ["market_group", "market_name", "d_q"]
    ).d_market_trend.transform("median")
    market["d_market_abschg"] = market.groupby(MARKET).d_market_trend.transform(
        lambda x: x.abs().expanding().mean()
    )
    raw = raw.merge(
        market.drop(columns=[BASE, "vacancy_rate_change_3m"]),
        on=["d_q", *MARKET],
        how="left",
        validate="many_to_one",
    )
    raw.index = panel.index
    return raw


def direct_median(panel):
    local = 0.45 * panel.d_ind_histmed + 0.55 * panel.d_ind_ewm
    pooled = (
        0.5 * panel.d_ind_cityseason
        + 0.25 * panel.d_ind_crossmed
        + 0.25 * panel.d_ind_cross
    )
    return panel[BASE].to_numpy() + (0.55 * local + 0.45 * pooled).to_numpy()


def training_pairs(panel):
    labels = panel[ID + ["d_q", CURRENT]].copy()
    labels.d_q -= 1
    labels = labels.rename(columns={CURRENT: "d_target"})
    return panel.merge(labels, on=ID + ["d_q"], how="inner", validate="one_to_one")


def design(panel):
    x = pd.DataFrame(index=panel.index)
    x["v"] = panel[BASE]
    x["last_q_change"] = panel["vacancy_rate_change_3m"]
    x["year_change"] = panel["vacancy_rate_change_12m"]
    for k in ["d_market_med", "d_market_mean", "d_market_ma3"]:
        x[k] = panel[k] - panel[BASE]
    for k in [
        "d_cross_market_trend",
        "d_sector_trend",
        "d_ind_cross",
        "d_ind_mean",
        "d_ind_season",
        "d_ind_ewm",
        ADJ,
    ]:
        x[k] = panel[k]
    for k in F:
        if k not in x and not k.startswith("d_market_m"):
            x[k] = panel[k]
    for k in [
        "industry_opening_rate_pct",
        "industry_survival_rate_over_1_year",
        "industry_prev_closure_frequency",
        "district_closure_frequency",
    ]:
        x[k] = panel[k]
    x["n"] = np.log1p(panel[STORES])
    x["q"] = panel["d_q"] % 4
    for value in ["small", "collective"]:
        x[value] = (panel.building_type == value).astype(float)
    return x.astype("float32")


def fit_direct(history):
    """마지막 관측분기까지 학습. history는 enrich_direct의 결과 또는 원 패널이다."""
    if not all(column in history for column in F):
        history = enrich_direct(history)
    pairs = training_pairs(history)
    # 같은 시장 충격이 여러 업종에서 반복되므로 고정 seed의 행 표본으로 변화 과적합을 줄인다.
    pairs = pairs.sample(min(50000, len(pairs)), random_state=150).sort_index()
    x = design(pairs)
    base = direct_median(pairs)
    model = HistGradientBoostingRegressor(
        loss="absolute_error",
        max_depth=2,
        max_iter=60,
        max_bins=64,
        min_samples_leaf=160,
        l2_regularization=30,
        learning_rate=0.05,
        early_stopping=False,
        random_state=98,
    )
    model.fit(x, pairs.d_target.to_numpy() - base)
    return model


def predict_direct(model, rows):
    """rows는 전체 패널에서 enrich_direct를 거친 행이다."""
    if not all(f in rows for f in F):
        raise ValueError(
            "예측 시점까지의 패널에 enrich_direct를 적용한 뒤 행을 선택하십시오."
        )
    base = direct_median(rows)
    corrected = np.clip(base + model.predict(design(rows)), 0, 100)
    return 0.5 * np.clip(base, 0, 100) + 0.5 * corrected
