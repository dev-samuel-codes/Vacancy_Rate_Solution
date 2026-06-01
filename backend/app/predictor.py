from .services import get_service


def predict_vacancy_3m(
    market_group: str,
    market_name: str,
    building_type_label: str,
    business_type: str,
) -> float:
    result = get_service().prediction(
        market_group=market_group,
        market_name=market_name,
        building_type_label=building_type_label,
        business_type=business_type,
    )
    return result["predicted_vacancy_rate_3m"]
