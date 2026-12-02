"""Combine predictions of the surveyed market rate and the industry adjustment."""
import numpy as np

from .component_residual import predict_residual
from .direct_forecast import predict_direct
from .market_forecast import predict_market


def combine(current_market, market_estimate, adjustment, residual, direct, market_weight, residual_weight, direct_weight):
    market = current_market + market_weight * (market_estimate - current_market)
    components = np.clip(market + adjustment, 0, 100)
    components = np.clip(components + residual_weight * residual, 0, 100)
    return np.clip(components + direct_weight * (direct - components), 0, 100)


class QuarterlyVacancyForecast:
    def __init__(self, market_model, residual_model, direct_model, market_weight, residual_weight, direct_weight):
        self.market_model = market_model
        self.direct_model = direct_model
        self.market_weight = market_weight
        self.direct_weight = direct_weight
        self.residual_model = residual_model
        self.residual_weight = residual_weight

    def predict(self, rows):
        current = rows["vacancy_rate"].to_numpy(dtype=float)
        market = predict_market(self.market_model, rows, weight=1.0) if self.market_weight else current
        direct = predict_direct(self.direct_model, rows) if self.direct_weight else current
        adjustment = rows["industry_adjustment_forecast"].to_numpy(dtype=float)
        if not np.isfinite(adjustment).all():
            raise ValueError("업종별 폐업률 예측 입력에 결측값이 있습니다.")
        residual = predict_residual(self.residual_model, rows) if self.residual_weight else 0.0
        return combine(current, market, adjustment, residual, direct, self.market_weight, self.residual_weight, self.direct_weight)
