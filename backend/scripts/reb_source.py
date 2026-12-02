"""한국부동산원 상업용부동산 임대동향조사 서울 하위시장 분기표."""
import re
from io import BytesIO
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.request import urlopen
from zipfile import ZipFile

import pandas as pd
from openpyxl import load_workbook


# 2024Q3 상권·코드 개편을 기준으로 해당 시기의 조사표를 읽는다.
# 2026Q3 책자는 상가만 별책으로 발행되었고 2022Q4부터 집합상가 공실률을 담는다.
REPORTS = (
    ("reb_2024Q2.xlsx", 3366, 3706, "2021Q1", "2024Q2"),
    ("reb_2026Q3.xlsx", 3996, 5066, "2024Q3", "2026Q3"),
)
BASE_URL = "https://www.reb.or.kr/r-one/portal/bbs/rpt/downloadAttachFile.do"
BUILDINGS = (
    ("medium_large", "중대형상가", "203", "204"),
    ("small", "소규모상가", "303", "304"),
    ("collective", "집합상가", "403", "404"),
)
KEY = ["quarter", "market_group", "market_name", "building_type", "building_type_label", "reb_market_code"]


def _get_report(path: Path, seq: int, file_seq: int) -> None:
    if path.is_file():
        return
    url = f"{BASE_URL}?bbsCd=RPT&seq={seq}&fileSeq={file_seq}"
    with urlopen(url, timeout=120) as response:
        content = response.read()
    with ZipFile(BytesIO(content)) as archive:
        if "xl/workbook.xml" not in archive.namelist() or archive.testzip() is not None:
            raise ValueError(f"손상된 통계표: {url}")
    with NamedTemporaryFile(dir=path.parent, suffix=".part", delete=False) as tmp:
        try:
            tmp.write(content)
            tmp.close()
            Path(tmp.name).replace(path)
        finally:
            Path(tmp.name).unlink(missing_ok=True)


def _read_sheet(sheet, btype, label, start, end, measure):
    rows = sheet.iter_rows(min_row=4, values_only=True)
    header = next(rows)
    unit, multiplier = ("공실률(%)", 1) if measure == "vacancy_rate" else ("임대료(천원/㎡)", 1000)
    code_index = next(i for i, v in enumerate(header) if v in ("지역CODE", "코드"))
    unit_index = header.index("항목")
    periods = {}
    for i, value in enumerate(header):
        match = re.fullmatch(r"(\d{4})\.([1-4])Q", str(value).strip())
        if match:
            period = pd.Period(f"{match[1]}Q{match[2]}", freq="Q")
            if start <= period <= end:
                periods[i] = period
    if not periods:
        raise ValueError(f"{sheet.title} 시트에 대상 분기가 없습니다.")

    data = []
    group = None
    for row in rows:
        if row[0] != "서울":
            continue
        name = str(row[1]).strip()
        subtotal = re.fullmatch(r"소계\((.+?)지역\)", name)
        if subtotal:
            group = subtotal[1]
            continue
        if name in {"계", "합계"}:
            continue
        if group is None or row[unit_index] != unit or row[code_index] is None:
            raise ValueError(f"{sheet.title} 상권 또는 단위 확인 필요: {row[:4]}")
        for i, quarter in periods.items():
            value = row[i]
            if value is None or str(value).strip() in {"", "-", "－", "…"}:
                continue
            data.append((quarter, group, name, btype, label, str(row[code_index]), float(value) * multiplier))
    return pd.DataFrame(data, columns=[*KEY, measure])


def load_reb(data_dir: Path) -> pd.DataFrame:
    """세부 상권별 공실률(%)과 1㎡당 월 임대료(원). 실측 공실률이 있는 행만 반환한다."""
    raw = Path(data_dir) / "raw"
    raw.mkdir(exist_ok=True, parents=True)
    frames = []
    for filename, seq, file_seq, first, last in REPORTS:
        path = raw / filename
        _get_report(path, seq, file_seq)
        start, end = pd.Period(first, freq="Q"), pd.Period(last, freq="Q")
        book = load_workbook(path, read_only=True, data_only=True)
        try:
            for btype, label, vac_sheet, rent_sheet in BUILDINGS:
                vacancy = _read_sheet(book[vac_sheet], btype, label, start, end, "vacancy_rate")
                rent = _read_sheet(book[rent_sheet], btype, label, start, end, "monthly_rent_per_sqm")
                frames.append(vacancy.merge(rent, on=KEY, how="left", validate="one_to_one"))
        finally:
            book.close()
    out = pd.concat(frames, ignore_index=True).sort_values(KEY, ignore_index=True)
    if out.duplicated(KEY[:4]).any() or not out.vacancy_rate.between(0, 100).all():
        raise ValueError("중복 상권 또는 공실률 범위 오류")
    for _, _, _, first, last in REPORTS:
        expected = pd.period_range(first, last, freq="Q")
        if set(expected) - set(out.quarter):
            raise ValueError(f"한국부동산원 통계표에 수집되지 않은 분기가 있습니다: {first}~{last}")
    return out
