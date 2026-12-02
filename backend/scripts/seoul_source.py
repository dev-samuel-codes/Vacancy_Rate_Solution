"""서울시 상권분석서비스의 자치구·분기 원자료를 읽습니다.

OA-22173은 당기 폐업을 포함한 전체 점포수, 개·폐업 건수, 공식 비율(%)을
제공합니다. OA-22179는 서울시·KT 생활인구에 기반한 도로 10m 단위
추정 유동인구의 집계치(명)입니다. 점포에만 업종 구분이 있습니다.
두 공개본의 2026-09-11 갱신 시점에 최신 관측 분기는 2026Q2였습니다.
quarter는 관측 기준 분기이며 자료 공개일을 나타내지 않습니다.

https://data.seoul.go.kr/dataList/OA-22173/S/1/datasetView.do
https://data.seoul.go.kr/dataList/OA-22179/S/1/datasetView.do
https://golmok.seoul.go.kr/introduce.do
"""
from __future__ import annotations

from io import BytesIO
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.parse import urlencode
from urllib.request import Request, urlopen

import pandas as pd


DOWNLOAD_URL = "https://datafile.seoul.go.kr/bigfile/iot/sheet/csv/download.do"
KEY_COLUMNS = {"기준_년분기_코드": "quarter", "자치구_코드_명": "district"}
STORE_COLUMNS = {
    **KEY_COLUMNS,
    "서비스_업종_코드_명": "business_type",
    "전체_점포_수": "industry_store_count",
    "개업_점포_수": "industry_openings",
    "폐업_점포_수": "industry_closures",
    "개업_율": "industry_opening_rate_pct",
    "폐업_률": "industry_closure_rate_pct",
    "프랜차이즈_점포_수": "industry_franchise_count",
}
POPULATION_COLUMNS = {
    **KEY_COLUMNS,
    "총_유동인구_수": "district_foot_traffic",
    "연령대_10_유동인구_수": "district_foot_traffic_age_10",
    "연령대_20_유동인구_수": "district_foot_traffic_age_20",
    "연령대_30_유동인구_수": "district_foot_traffic_age_30",
    "연령대_40_유동인구_수": "district_foot_traffic_age_40",
    "연령대_50_유동인구_수": "district_foot_traffic_age_50",
    "연령대_60_이상_유동인구_수": "district_foot_traffic_age_60_plus",
}


def _read_table(data_dir: Path, dataset: str, columns: dict[str, str]) -> pd.DataFrame:
    raw_path = data_dir / "raw" / f"{dataset}.csv"
    downloaded = None
    if raw_path.exists():
        source = raw_path
    else:
        form = {"infId": dataset, "srvType": "S", "serviceKind": "1", "pageNo": "1"}
        request = Request(DOWNLOAD_URL, data=urlencode(form).encode("ascii"),
                          headers={"Referer": "https://data.seoul.go.kr/"})
        with urlopen(request, timeout=60) as response:
            downloaded = response.read()
        source = BytesIO(downloaded)
    table = pd.read_csv(source, encoding="cp949", usecols=columns.keys())
    if table.empty:
        raise ValueError(f"{dataset}: 빈 서울시 CSV")
    table = table.rename(columns=columns)
    code = table["quarter"].astype(str)
    if not code.str.fullmatch(r"\d{4}[1-4]").all():
        raise ValueError(f"{dataset}: 예상 형식과 다른 기준 분기")
    table["quarter"] = pd.PeriodIndex(code.str[:4] + "Q" + code.str[-1], freq="Q")
    keys = ["quarter", "district"]
    if "business_type" in table.columns:
        keys.append("business_type")
    if table[keys].isna().any().any() or table.duplicated(keys).any():
        raise ValueError(f"{dataset}: 분기별 관측 식별자 누락 또는 중복")
    values = table.columns.difference(keys)
    table[values] = table[values].apply(pd.to_numeric, errors="raise")
    if downloaded is not None:
        raw_path.parent.mkdir(parents=True, exist_ok=True)
        with NamedTemporaryFile(dir=raw_path.parent, suffix=".part", delete=False) as cache:
            temp_path = Path(cache.name)
            try:
                cache.write(downloaded)
                cache.close()
                temp_path.replace(raw_path)
            finally:
                temp_path.unlink(missing_ok=True)
    return table


def load_seoul(data_dir: Path, *, include_survival: bool = True) -> pd.DataFrame:
    """서울시 원문에 있는 구·업종·분기를 유지하며 지표를 결합합니다."""
    data_dir = Path(data_dir)
    stores = _read_table(data_dir, "OA-22173", STORE_COLUMNS)
    population = _read_table(data_dir, "OA-22179", POPULATION_COLUMNS)
    table = stores.merge(population, on=["quarter", "district"], how="left",
                         validate="many_to_one")
    if include_survival:
        from seoul_survival import load_survival

        survival = load_survival(data_dir)
        keys = ["quarter", "district", "business_type"]
        table = table.merge(survival, on=keys, how="left", validate="one_to_one")
    return table.sort_values(["quarter", "district", "business_type"]).reset_index(drop=True)
