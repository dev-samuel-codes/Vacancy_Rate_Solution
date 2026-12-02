"""서울신용보증재단 분기별 신생기업 1년 생존율. 원문 표 정의는 SOURCE_PAGE 참조.

동일 분기 1년 전 신생기업 중 기준 분기까지 생존한 비율을 조회한다.
구·업종별 공표율(%)을 서비스용 분율로 변환한다. '-'는 비공개/미산출 값이다.
점포 파일의 분기 범위와 업종 코드를 사용하며 발표일은 원문 응답에서 제공하지 않는다.
"""
from __future__ import annotations

import json
import sqlite3
import time
import zlib
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

import pandas as pd

SOURCE_PAGE = "https://golmok.seoul.go.kr/stateArea.do"
ENDPOINT = "https://golmok.seoul.go.kr/region/selectSurvivalRate.json"
PERIOD_FIELDS = ("FIRST_1Y", "SECOND_1Y", "THIRD_1Y")


def _request(task):
    period, code = task
    form = {
        "stdrYyCd": period.year,
        "stdrQuCd": period.quarter,
        "stdrMnCd": f"{period.year}{period.quarter * 3:02d}",
        "stdrSlctQu": "beforeQu",
        "selectTerm": "quarter",
        "svcIndutyCdL": code[:3] + "00000",
        "svcIndutyCdM": code,
        "stdrSigngu": "11",
        "selectInduty": "1",
        "infoCategory": "survival",
    }
    request = Request(ENDPOINT, data=urlencode(form).encode(), headers={"Referer": SOURCE_PAGE})
    for attempt in range(4):
        try:
            with urlopen(request, timeout=40) as response:
                raw = json.load(response)
            break
        except HTTPError as exc:
            if (exc.code != 429 and exc.code < 500) or attempt == 3:
                raise
            retry_after = exc.headers.get("Retry-After", "")
            delay = max(2 ** (attempt + 1), int(retry_after) if retry_after.isdigit() else 0)
        except (URLError, TimeoutError):
            if attempt == 3:
                raise
            delay = 2 ** (attempt + 1)
        time.sleep(delay)
    keys = ["NM", "CD"] + [field + suffix for field in PERIOD_FIELDS for suffix in ("", "_MOL", "_DEN")]
    rows = [{key: row[key] for key in keys} for row in raw if row["GUBUN"] == "gu"]
    if len(rows) != 25 or len({row["NM"] for row in rows}) != 25:
        raise ValueError(f"예상한 자치구 25개와 응답이 다릅니다: {code}, {period}")
    payload = zlib.compress(json.dumps(rows, ensure_ascii=False).encode())
    return str(period), code, payload


def load_survival(data_dir: Path) -> pd.DataFrame:
    """공식 점포 코드별 3개 분기 묶음을 재사용하고 구 단위 생존율을 반환한다."""
    raw_dir = Path(data_dir) / "raw"
    source = pd.read_csv(raw_dir / "OA-22173.csv", encoding="cp949", dtype=str,
                         usecols=["기준_년분기_코드", "서비스_업종_코드", "서비스_업종_코드_명"])
    codes = source[["서비스_업종_코드", "서비스_업종_코드_명"]].drop_duplicates()
    if codes["서비스_업종_코드"].duplicated().any():
        raise ValueError("공식 업종 명칭 변경이 감지되었습니다.")
    names = dict(codes.itertuples(index=False, name=None))
    periods = set(pd.Period(quarter[:4] + "Q" + quarter[4:], freq="Q")
                  for quarter in source["기준_년분기_코드"].unique())
    needed = set(periods)
    anchors = []
    while needed:
        latest = max(needed)
        anchors.append(latest)
        needed.difference_update([latest, latest - 1, latest - 2])
    tasks = [(anchor, code) for anchor in anchors for code in sorted(names)]
    connection = sqlite3.connect(raw_dir / "survival_seoul_district.sqlite3")
    records = []
    try:
        connection.execute(
            "CREATE TABLE IF NOT EXISTS response (anchor TEXT, code TEXT, gu_json_zlib BLOB NOT NULL, "
            "PRIMARY KEY (anchor, code))"
        )
        saved = set(connection.execute("SELECT anchor, code FROM response"))
        missing = [(anchor, code) for anchor, code in tasks if (str(anchor), code) not in saved]
        if missing:
            with ThreadPoolExecutor(max_workers=3) as pool:
                for result in pool.map(_request, missing):
                    with connection:
                        connection.execute("INSERT OR REPLACE INTO response VALUES (?, ?, ?)", result)
        for anchor, code in tasks:
            (packed,) = connection.execute("SELECT gu_json_zlib FROM response WHERE anchor=? AND code=?",
                                           (str(anchor), code)).fetchone()
            for row in json.loads(zlib.decompress(packed)):
                for offset, field in enumerate(PERIOD_FIELDS, start=-2):
                    period = anchor + offset
                    if period not in periods:
                        continue
                    value = row[field]
                    fraction = float(value) / 100 if value not in ("", "-", None) else float("nan")
                    if pd.notna(fraction) and not 0 <= fraction <= 1:
                        raise ValueError(f"공표 범위 밖의 생존율: {code} {period} {value}")
                    records.append((period, row["NM"], names[code], fraction))
    finally:
        connection.close()
    return pd.DataFrame(records, columns=["quarter", "district", "business_type", "industry_survival_rate_over_1_year"])
