from pydantic import BaseModel


class MarketPrediction(BaseModel):
    id: str
    region: str
    market_group: str
    market_name: str
    building_type: str
    building_type_label: str
    business_type: str
    latest_date: str
    current_vacancy_rate: float
    predicted_vacancy_rate_3m: float
    change_3m: float
    risk: str
