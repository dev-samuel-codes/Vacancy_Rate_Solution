"""시장 공실률 구성요소의 학습에 사용하는 2013~2021년 한국부동산원 관측."""
from pathlib import Path

import pandas as pd
from openpyxl import load_workbook

from reb_source import BUILDINGS, KEY, REPORTS, _get_report, _read_sheet


def load_market_history(data_dir: Path) -> pd.DataFrame:
    """서비스 패널 시작 전의 실제 분기 관측만 반환한다. 월 임대료 단위는 천원/㎡."""
    name, seq, file_seq, _, _ = REPORTS[0]
    raw = Path(data_dir) / "raw"
    raw.mkdir(parents=True, exist_ok=True)
    path = raw / name
    _get_report(path, seq, file_seq)
    start, end = pd.Period("2013Q1"), pd.Period("2021Q1")
    book = load_workbook(path, read_only=True, data_only=True)
    observations = []
    try:
        for typ, label, vac_sheet, rent_sheet in BUILDINGS:
            if typ == "collective":
                continue  # 집합상가 공실률은 2022Q4부터 공표된다.
            vacancy = _read_sheet(book[vac_sheet], typ, label, start, end, "vacancy_rate")
            rent = _read_sheet(book[rent_sheet], typ, label, start, end, "monthly_rent_per_sqm")
            observations.append(vacancy.merge(rent, on=KEY, how="left", validate="one_to_one"))
    finally:
        book.close()
    table = pd.concat(observations, ignore_index=True)
    if table.duplicated(KEY[:4]).any() or not table.vacancy_rate.between(0, 100).all():
        raise ValueError("한국부동산원 장기자료의 분기·시장 식별자 또는 공실률을 확인하세요.")
    table["monthly_rent_per_sqm"] /= 1000
    # 조사 연혁의 표본 개편을 경계로 둔다. 2021년은 서비스 패널의 초기 구간(0)과 이어진다.
    # https://www.reb.or.kr/reb/cm/cntnts/cntntsView.do?cntntsId=1049&mi=10335&statId=S237220284
    boundaries = ["2014Q1", "2015Q1", "2017Q1", "2018Q1", "2019Q1", "2020Q1", "2021Q1"]
    table["survey_regime"] = sum((table["quarter"] >= pd.Period(q)).astype(int) for q in boundaries) - len(boundaries)
    table["date"] = table["quarter"].dt.to_timestamp(how="end").dt.strftime("%Y-%m-%d")
    return table.sort_values(KEY, ignore_index=True)
