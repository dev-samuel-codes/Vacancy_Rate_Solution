from __future__ import annotations

import base64
import json
import math
import os
from functools import lru_cache
from pathlib import Path
from typing import Any

import joblib
import pandas as pd
import requests
from dotenv import load_dotenv


ROOT_DIR = Path(__file__).resolve().parents[2]
DATA_PATH = ROOT_DIR / "backend" / "data" / "vacancy_rate_model_reinforce_dataset.csv"
MODEL_PATH = ROOT_DIR / "backend" / "models" / "model.pkl"
PREPROCESSOR_PATH = ROOT_DIR / "backend" / "models" / "preprocessor.pkl"
COORDINATE_CACHE_PATH = ROOT_DIR / "backend" / "data" / "market_coordinates_cache.json"


def _clean_number(value: Any, fallback: float = 0.0) -> float:
    if value is None:
        return fallback
    try:
        number = float(value)
    except (TypeError, ValueError):
        return fallback
    if math.isnan(number) or math.isinf(number):
        return fallback
    return number


def _risk_label(current: float, predicted: float) -> str:
    if predicted >= 12 or predicted - current >= 1.5:
        return "높음"
    if predicted >= 8 or predicted - current >= 0.5:
        return "보통"
    return "낮음"


def _encode_id(parts: list[str]) -> str:
    payload = json.dumps(parts, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    return base64.urlsafe_b64encode(payload).decode("ascii").rstrip("=")


def _decode_id(record_id: str) -> list[str]:
    padded = record_id + "=" * (-len(record_id) % 4)
    payload = base64.urlsafe_b64decode(padded.encode("ascii")).decode("utf-8")
    return json.loads(payload)


class VacancyModelService:
    def __init__(self) -> None:
        load_dotenv(ROOT_DIR / ".env")
        self.model = joblib.load(MODEL_PATH)
        # New artifacts carry their input schema so concurrent readers use the matching version.
        self.preprocessor: dict[str, Any] = getattr(self.model, "preprocessing_", None) or joblib.load(PREPROCESSOR_PATH)
        self.prediction_mode = self.preprocessor.get("prediction_mode", "direct")
        self.columns: list[str] = self.preprocessor["columns"]
        self.categorical_columns: list[str] = self.preprocessor["categorical_columns"]

        numeric_columns = self.preprocessor.get("numeric_columns")
        if numeric_columns is None:
            numeric_columns = [
                column
                for column in self.columns
                if not any(column.startswith(f"{category}_") for category in self.categorical_columns)
            ]
        metadata_columns = [
            "date",
            "region",
            "market_group",
            "market_name",
            "building_type",
            "building_type_label",
            "business_type",
            "geo_level",
            "district",
            "target_data_source",
            "current_sbiz_store_count_total",
            "industry_current_sbiz_store_count",
            "industry_survival_rate_over_1_year",
            "industry_prev_closure_frequency",
            "industry_active_share",
            "industry_opening_share",
            "industry_closure_share",
            "monthly_rent_per_sqm",
            "vacancy_rate",
        ]
        self.source_columns = sorted(set(numeric_columns + self.categorical_columns + metadata_columns))
        self.data = self._load_data()
        self.latest_date = str(self.data["date"].max())
        self.current_data = self.data[self.data["date"] == self.latest_date].copy()
        self.coordinate_cache = self._load_coordinate_cache()

    def _load_data(self) -> pd.DataFrame:
        data = pd.read_csv(DATA_PATH, usecols=lambda column: column in self.source_columns, encoding="utf-8-sig")
        data["date"] = pd.to_datetime(data["date"], errors="coerce")
        data = data.dropna(subset=["date", "market_group", "market_name", "building_type_label", "business_type"])
        data["date"] = data["date"].dt.strftime("%Y-%m-%d")
        return data

    def _load_coordinate_cache(self) -> dict[str, dict[str, Any]]:
        if not COORDINATE_CACHE_PATH.exists():
            return {}
        try:
            return json.loads(COORDINATE_CACHE_PATH.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            return {}

    def _save_coordinate_cache(self) -> None:
        COORDINATE_CACHE_PATH.write_text(
            json.dumps(self.coordinate_cache, ensure_ascii=False, indent=2),
            encoding="utf-8",
        )

    def _feature_frame(self, rows: pd.DataFrame) -> pd.DataFrame:
        if self.preprocessor.get("input_kind") == "raw_panel":
            return rows[self.columns]
        raw = rows[[column for column in self.source_columns if column in rows.columns]].copy()
        numeric = self.preprocessor.get("numeric_columns")
        if numeric is not None:
            raw[numeric] = raw[numeric].astype("float32")
        features = pd.get_dummies(raw, columns=self.categorical_columns, dtype=bool)
        return features.reindex(columns=self.columns, fill_value=0)

    def _predict_rows(self, rows: pd.DataFrame) -> list[float]:
        if rows.empty:
            return []
        raw_predictions = self.model.predict(self._feature_frame(rows))
        if self.preprocessor.get("target_transform") == "change_from_current":
            predictions = raw_predictions + rows["industry_adjusted_vacancy_rate"].to_numpy()
        elif self.prediction_mode == "delta":
            predictions = [
                _clean_number(row.get("vacancy_rate")) + _clean_number(delta)
                for (_, row), delta in zip(rows.iterrows(), raw_predictions)
            ]
        else:
            predictions = raw_predictions
        if "target_transform" in self.preprocessor:
            predictions = [min(100.0, max(0.0, value)) for value in predictions]
        return [round(_clean_number(value), 2) for value in predictions]

    def _record_payload(self, row: pd.Series, predicted: float, include_coordinates: bool = False) -> dict[str, Any]:
        current_source = "industry_adjusted_vacancy_rate" if self.prediction_mode == "industry_adjusted_direct" else "vacancy_rate"
        current = round(_clean_number(row.get(current_source), _clean_number(row.get("vacancy_rate"))), 2)
        model_prediction = round(predicted, 2)
        district_value = row.get("district", "")
        district = "" if pd.isna(district_value) else str(district_value)
        survival = row.get("industry_survival_rate_over_1_year")
        payload = {
            "id": _encode_id([
                str(row.get("market_group", "")),
                str(row.get("market_name", "")),
                str(row.get("building_type", "")),
                str(row.get("building_type_label", "")),
                str(row.get("business_type", "")),
            ]),
            "region": str(row.get("region", "서울")),
            "market_group": str(row.get("market_group", "")),
            "market_name": str(row.get("market_name", "")),
            "building_type": str(row.get("building_type", "")),
            "building_type_label": str(row.get("building_type_label", "")),
            "business_type": str(row.get("business_type", "")),
            "geo_level": str(row.get("geo_level", "")),
            "district": district,
            "latest_date": str(row.get("date", self.latest_date)),
            "current_vacancy_rate": current,
            "predicted_vacancy_rate_3m": model_prediction,
            "change_3m": round(model_prediction - current, 2),
            "prediction_mode": self.prediction_mode,
            "risk": _risk_label(current, model_prediction),
            "monthly_rent_per_sqm": round(_clean_number(row.get("monthly_rent_per_sqm")), 2),
            "store_count": int(_clean_number(row.get("industry_current_sbiz_store_count"), _clean_number(row.get("current_sbiz_store_count_total")))),
            "survival_rate_over_1_year": None if pd.isna(survival) else round(float(survival), 3),
            "closure_frequency": round(_clean_number(row.get("industry_prev_closure_frequency")), 3),
            "source": str(row.get("target_data_source", "")),
        }
        if include_coordinates:
            payload.update(self._coordinates_for(payload["market_name"]))
        return payload

    def _coordinates_for(self, market_name: str) -> dict[str, Any]:
        if market_name in self.coordinate_cache:
            return self.coordinate_cache[market_name]

        key = os.getenv("VWORLD_API_KEY") or os.getenv("VITE_VWORLD_API_KEY")
        coordinates: dict[str, Any] | None = None
        if key:
            try:
                response = requests.get(
                    "https://api.vworld.kr/req/search",
                    params={
                        "service": "search",
                        "request": "search",
                        "version": "2.0",
                        "crs": "EPSG:4326",
                        "size": 1,
                        "page": 1,
                        "query": f"서울 {market_name}",
                        "type": "PLACE",
                        "format": "json",
                        "key": key,
                    },
                    timeout=3,
                )
                data = response.json()
                items = data.get("response", {}).get("result", {}).get("items", [])
                if items:
                    point = items[0]["point"]
                    coordinates = {
                        "lat": float(point["y"]),
                        "lng": float(point["x"]),
                        "coordinate_source": "vworld_search",
                    }
            except Exception:
                coordinates = None

        if coordinates is None:
            # The CSV has no coordinate columns. This keeps the map usable while making the source explicit.
            seed = abs(hash(market_name))
            angle = (seed % 360) * math.pi / 180
            radius = 0.035 + ((seed // 360) % 35) / 1000
            coordinates = {
                "lat": round(37.5665 + math.sin(angle) * radius, 6),
                "lng": round(126.9780 + math.cos(angle) * radius, 6),
                "coordinate_source": "estimated_layout",
            }

        self.coordinate_cache[market_name] = coordinates
        self._save_coordinate_cache()
        return coordinates

    def options(self) -> dict[str, Any]:
        data = self.current_data
        market_groups = sorted(data["market_group"].dropna().unique().tolist())
        default_group = "강남" if "강남" in market_groups else market_groups[0]
        choices: dict[str, dict[str, dict[str, list[str]]]] = {}
        group_keys = ["market_group", "market_name", "building_type_label"]
        for (group, market, building), rows in data.groupby(group_keys, sort=True):
            choices.setdefault(group, {}).setdefault(market, {})[building] = sorted(rows["business_type"].unique())
        markets_by_group = {group: list(markets) for group, markets in choices.items()}
        buildings_by_market = {
            group: {name: list(buildings) for name, buildings in markets.items()}
            for group, markets in choices.items()
        }
        default_market = markets_by_group[default_group][0]
        buildings = choices[default_group][default_market]
        default_building = "중대형상가" if "중대형상가" in buildings else next(iter(buildings))
        industries = buildings[default_building]
        return {
            "region": "서울",
            "latest_date": self.latest_date,
            "row_count": int(len(self.data)),
            "current_row_count": int(len(self.current_data)),
            "prediction_mode": self.prediction_mode,
            "market_groups": market_groups,
            "market_names": markets_by_group[default_group],
            "market_names_by_group": markets_by_group,
            "building_type_labels_by_market": buildings_by_market,
            "business_types_by_market_building": choices,
            "building_type_labels": sorted(data["building_type_label"].dropna().unique().tolist()),
            "business_types": sorted(data["business_type"].dropna().unique().tolist()),
            "defaults": {
                "market_group": default_group,
                "market_name": default_market,
                "building_type_label": default_building,
                "business_type": "분식" if "분식" in industries else industries[0],
            },
        }

    def markets(
        self,
        market_group: str | None = None,
        market_name: str | None = None,
        district: str | None = None,
        building_type_label: str | None = None,
        business_type: str | None = None,
        query: str | None = None,
        limit: int = 50,
        include_coordinates: bool = False,
    ) -> dict[str, Any]:
        data = self.current_data
        if market_group:
            data = data[data["market_group"] == market_group]
        if market_name:
            data = data[data["market_name"] == market_name]
        if district:
            data = data[data["district"] == district]
        if building_type_label:
            data = data[data["building_type_label"] == building_type_label]
        if business_type:
            data = data[data["business_type"] == business_type]
        if query:
            mask = (
                data["market_group"].str.contains(query, case=False, na=False)
                | data["market_name"].str.contains(query, case=False, na=False)
                | data["business_type"].str.contains(query, case=False, na=False)
                | data["building_type_label"].str.contains(query, case=False, na=False)
            )
            data = data[mask]

        sort_columns = ["market_group", "market_name", "building_type_label", "business_type", "date"]
        data = data.sort_values(sort_columns).head(max(1, min(limit, 100)))
        predictions = self._predict_rows(data)
        records = [
            self._record_payload(row, predicted, include_coordinates=include_coordinates)
            for (_, row), predicted in zip(data.iterrows(), predictions)
        ]
        records.sort(key=lambda item: (item["predicted_vacancy_rate_3m"], item["change_3m"]), reverse=True)
        return {"items": records, "total": int(len(records)), "latest_date": self.latest_date}

    def districts(
        self,
        market_group: str | None = None,
        building_type_label: str | None = None,
        business_type: str | None = None,
    ) -> dict[str, Any]:
        data = self.current_data
        if market_group:
            data = data[data["market_group"] == market_group]
        if building_type_label:
            data = data[data["building_type_label"] == building_type_label]
        if business_type:
            data = data[data["business_type"] == business_type]

        if data.empty:
            return {"items": [], "total": 0, "latest_date": self.latest_date}

        predictions = self._predict_rows(data)
        records = [
            self._record_payload(row, predicted, include_coordinates=False)
            for (_, row), predicted in zip(data.iterrows(), predictions)
        ]

        districts: list[dict[str, Any]] = []
        for district, district_records in sorted(
            ((name, [item for item in records if item["district"] == name]) for name in {item["district"] for item in records}),
            key=lambda pair: pair[0],
        ):
            if not district:
                continue
            row_count = len(district_records)
            current = round(sum(item["current_vacancy_rate"] for item in district_records) / row_count, 2)
            predicted = round(sum(item["predicted_vacancy_rate_3m"] for item in district_records) / row_count, 2)
            top_markets = sorted(
                district_records,
                key=lambda item: (item["predicted_vacancy_rate_3m"], item["change_3m"]),
                reverse=True,
            )[:5]
            districts.append(
                {
                    "district": district,
                    "row_count": row_count,
                    "current_vacancy_rate": current,
                    "predicted_vacancy_rate_3m": predicted,
                    "change_3m": round(predicted - current, 2),
                    "risk": _risk_label(current, predicted),
                    "top_markets": top_markets,
                }
            )

        return {"items": districts, "total": len(districts), "latest_date": self.latest_date}

    def prediction(
        self,
        market_group: str,
        market_name: str,
        building_type_label: str,
        business_type: str,
    ) -> dict[str, Any]:
        data = self.current_data[
            (self.current_data["market_group"] == market_group)
            & (self.current_data["market_name"] == market_name)
            & (self.current_data["building_type_label"] == building_type_label)
            & (self.current_data["business_type"] == business_type)
        ]
        if data.empty:
            raise ValueError("조건에 맞는 서울 상권 데이터가 없습니다.")

        row = data.sort_values("date").tail(1).iloc[0]
        predicted = self._predict_rows(pd.DataFrame([row]))[0]
        return self._record_payload(row, predicted, include_coordinates=False)

    def detail(self, record_id: str) -> dict[str, Any]:
        market_group, market_name, building_type, building_type_label, business_type = _decode_id(record_id)
        data = self.data[
            (self.data["market_group"] == market_group)
            & (self.data["market_name"] == market_name)
            & (self.data["building_type"] == building_type)
            & (self.data["building_type_label"] == building_type_label)
            & (self.data["business_type"] == business_type)
        ].sort_values("date")
        if data.empty:
            raise ValueError("해당 상권 데이터를 찾을 수 없습니다.")

        row = data.tail(1).iloc[0]
        predicted = self._predict_rows(pd.DataFrame([row]))[0]
        history_column = (
            "industry_adjusted_vacancy_rate"
            if self.prediction_mode == "industry_adjusted_direct" and "industry_adjusted_vacancy_rate" in data
            else "vacancy_rate"
        )
        history = [
            {
                "date": str(item["date"]),
                "vacancy_rate": round(_clean_number(item[history_column]), 2),
                "monthly_rent_per_sqm": round(_clean_number(item["monthly_rent_per_sqm"]), 2),
            }
            for item in data.tail(12).to_dict("records")
        ]
        return {
            **self._record_payload(row, predicted, include_coordinates=True),
            "history": history,
        }


@lru_cache(maxsize=1)
def get_service() -> VacancyModelService:
    return VacancyModelService()
