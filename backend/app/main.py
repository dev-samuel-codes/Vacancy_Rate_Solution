from __future__ import annotations

from typing import Optional

from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from .services import VacancyModelService, get_service


app = FastAPI(title="동네채움 서울 상권 예측 API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health(service: VacancyModelService = Depends(get_service)):
    return {
        "ok": True,
        "region": "서울",
        "latest_date": service.latest_date,
        "data_rows": int(len(service.data)),
        "current_rows": int(len(service.current_data)),
        "prediction_mode": service.prediction_mode,
    }


@app.get("/api/options")
def options(service: VacancyModelService = Depends(get_service)):
    return service.options()


@app.get("/api/markets")
def markets(
    market_group: Optional[str] = None,
    market_name: Optional[str] = None,
    district: Optional[str] = None,
    building_type_label: Optional[str] = None,
    business_type: Optional[str] = None,
    query: Optional[str] = None,
    limit: int = Query(default=50, ge=1, le=100),
    include_coordinates: bool = False,
    service: VacancyModelService = Depends(get_service),
):
    return service.markets(
        market_group=market_group,
        market_name=market_name,
        district=district,
        building_type_label=building_type_label,
        business_type=business_type,
        query=query,
        limit=limit,
        include_coordinates=include_coordinates,
    )


@app.get("/api/districts")
def districts(
    market_group: Optional[str] = None,
    building_type_label: Optional[str] = None,
    business_type: Optional[str] = None,
    service: VacancyModelService = Depends(get_service),
):
    return service.districts(
        market_group=market_group,
        building_type_label=building_type_label,
        business_type=business_type,
    )


@app.get("/api/prediction")
def prediction(
    market_group: str,
    market_name: str,
    building_type_label: str,
    business_type: str,
    service: VacancyModelService = Depends(get_service),
):
    try:
        return service.prediction(
            market_group=market_group,
            market_name=market_name,
            building_type_label=building_type_label,
            business_type=business_type,
        )
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@app.get("/api/markets/{record_id}")
def market_detail(record_id: str, service: VacancyModelService = Depends(get_service)):
    try:
        return service.detail(record_id)
    except (ValueError, UnicodeDecodeError) as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
