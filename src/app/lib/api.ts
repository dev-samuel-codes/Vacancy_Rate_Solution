const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api';

export interface ApiOptions {
  region: string;
  latest_date: string;
  row_count: number;
  current_row_count: number;
  prediction_mode?: string;
  market_groups: string[];
  market_names: string[];
  building_type_labels: string[];
  business_types: string[];
  market_names_by_group?: Record<string, string[]>;
  building_type_labels_by_market?: Record<string, Record<string, string[]>>;
  business_types_by_market_building?: Record<string, Record<string, Record<string, string[]>>>;
  defaults: {
    market_group: string;
    market_name: string;
    building_type_label: string;
    business_type: string;
  };
}

export interface MarketPrediction {
  id: string;
  region: string;
  market_group: string;
  market_name: string;
  building_type: string;
  building_type_label: string;
  business_type: string;
  geo_level: string;
  district: string;
  latest_date: string;
  current_vacancy_rate: number;
  predicted_vacancy_rate_3m: number;
  change_3m: number;
  prediction_mode?: string;
  risk: string;
  monthly_rent_per_sqm: number;
  store_count: number;
  survival_rate_over_1_year: number | null;
  closure_frequency: number;
  source: string;
  lat?: number;
  lng?: number;
  coordinate_source?: string;
}

export interface MarketDetail extends MarketPrediction {
  history: Array<{
    date: string;
    vacancy_rate: number;
    monthly_rent_per_sqm: number;
  }>;
}

export interface MarketsResponse {
  items: MarketPrediction[];
  total: number;
  latest_date: string;
}

export interface DistrictPrediction {
  district: string;
  row_count: number;
  current_vacancy_rate: number;
  predicted_vacancy_rate_3m: number;
  change_3m: number;
  risk: string;
  top_markets: MarketPrediction[];
}

export interface DistrictsResponse {
  items: DistrictPrediction[];
  total: number;
  latest_date: string;
}

async function apiGet<T>(path: string, params?: Record<string, string | number | boolean | undefined>) {
  const url = new URL(`${API_BASE_URL}${path}`);
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== '') {
      url.searchParams.set(key, String(value));
    }
  });

  const response = await fetch(url.toString());
  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `API request failed: ${response.status}`);
  }
  return response.json() as Promise<T>;
}

export function getOptions() {
  return apiGet<ApiOptions>('/options');
}

export function getMarkets(params?: Record<string, string | number | boolean | undefined>) {
  return apiGet<MarketsResponse>('/markets', params);
}

export function getDistricts(params?: Record<string, string | number | boolean | undefined>) {
  return apiGet<DistrictsResponse>('/districts', params);
}

export function getPrediction(params: ApiOptions['defaults']) {
  return apiGet<MarketPrediction>('/prediction', params);
}

export function getMarketDetail(id: string) {
  return apiGet<MarketDetail>(`/markets/${id}`);
}
