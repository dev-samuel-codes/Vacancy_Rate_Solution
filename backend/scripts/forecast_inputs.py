"""Prepare dated, causal predictors once per panel for both training and serving."""
from pathlib import Path

import pandas as pd

from backend.app.direct_forecast import enrich_direct
from industry_forecast import make_industry_forecasts


def prepare_forecast_inputs(panel, data_dir):
    panel = panel.drop(columns=[c for c in panel if c.startswith("d_")])
    dates = pd.to_datetime(panel["date"])
    end_origin = dates.max().to_period("Q")
    industry = make_industry_forecasts(Path(data_dir) / "raw" / "OA-22173.csv", end_origin=end_origin)
    keys = ["date", "district", "business_type"]
    panel = panel.drop(columns=[col for col in industry if col not in keys and col in panel]).copy()
    panel["date"] = dates.dt.strftime("%Y-%m-%d")
    joined = panel.merge(industry, on=keys, how="left", validate="many_to_one")
    if joined["industry_adjustment_forecast"].isna().any():
        raise ValueError("원본 점포 자료와 분기별 패널이 일치하지 않습니다.")
    return enrich_direct(joined)
