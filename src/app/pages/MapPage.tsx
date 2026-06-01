import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Building2, MapPin, Navigation } from 'lucide-react';
import { useNavigate } from 'react-router';
import SeoulDistrictMapSeparated from '../components/SeoulDistrictMapSeparated';
import { ApiOptions, DistrictPrediction, getDistricts, getOptions } from '../lib/api';

function riskClass(risk?: string) {
  if (risk === '높음') return 'text-red-600 bg-red-100 border-red-200';
  if (risk === '보통') return 'text-yellow-700 bg-yellow-100 border-yellow-200';
  if (risk === '낮음') return 'text-emerald-700 bg-emerald-100 border-emerald-200';
  return 'text-muted-foreground bg-secondary/70 border-border';
}

export function MapPage() {
  const navigate = useNavigate();
  const [options, setOptions] = useState<ApiOptions | null>(null);
  const [districts, setDistricts] = useState<DistrictPrediction[]>([]);
  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [marketGroup, setMarketGroup] = useState('');
  const [buildingType, setBuildingType] = useState('');
  const [businessType, setBusinessType] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getOptions()
      .then((data) => {
        setOptions(data);
        setBuildingType(data.defaults.building_type_label);
        setBusinessType(data.defaults.business_type);
      })
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    if (!options) return;
    setLoading(true);
    getDistricts({
      market_group: marketGroup,
      building_type_label: buildingType,
      business_type: businessType,
    })
      .then((data) => {
        setDistricts(data.items);
        setError('');
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [options, marketGroup, buildingType, businessType]);

  const districtByName = useMemo(() => {
    return new Map(districts.map((district) => [district.district, district]));
  }, [districts]);

  const selectedSummary = selectedDistrict ? districtByName.get(selectedDistrict) : undefined;
  const districtRows = districts.reduce((sum, district) => sum + district.row_count, 0);

  return (
    <div className="h-screen overflow-hidden bg-gradient-to-br from-background via-secondary/20 to-background pt-16">
      <div className="mx-auto flex h-[calc(100vh-4rem)] max-w-7xl flex-col px-4 py-4 sm:px-6 lg:px-8">
        <div className="mb-4 shrink-0">
          <div className="flex items-center gap-2 mb-1.5">
            <MapPin className="w-5 h-5 text-primary" />
            <span className="text-sm text-primary font-medium">서울 구별 예측 지도</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-1">지도</h1>
          <p className="text-sm text-muted-foreground">
            서울 25개 구를 클릭해 저장 모델의 3개월 후 공실률 예측을 구 단위로 확인합니다.
          </p>
        </div>

        <div className="mb-4 grid shrink-0 grid-cols-1 gap-3 sm:grid-cols-3">
          <select value={marketGroup} onChange={(event) => setMarketGroup(event.target.value)} className="h-10 rounded-xl border border-border/50 bg-card px-3 text-sm">
            <option value="">상권 그룹 전체</option>
            {options?.market_groups.map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
          <select value={buildingType} onChange={(event) => setBuildingType(event.target.value)} className="h-10 rounded-xl border border-border/50 bg-card px-3 text-sm">
            <option value="">상가 유형 전체</option>
            {options?.building_type_labels.map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
          <select value={businessType} onChange={(event) => setBusinessType(event.target.value)} className="h-10 rounded-xl border border-border/50 bg-card px-3 text-sm">
            <option value="">업종 전체</option>
            {options?.business_types.map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </div>

        {error && (
          <div className="mb-4 flex shrink-0 items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle className="w-4 h-4" />
            {error}
          </div>
        )}

        <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-4">
          <div className="flex min-h-0 flex-col rounded-2xl border border-border/50 bg-card p-4 shadow-sm lg:col-span-3">
            <div className="mb-3 flex shrink-0 flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <h2 className="text-sm font-semibold text-foreground">서울 행정구 클릭 지도</h2>
            </div>

            <div className="relative mx-auto min-h-0 w-full max-w-[920px] flex-1 overflow-hidden rounded-xl border border-border/50 bg-transparent">
              <SeoulDistrictMapSeparated
                className="block w-full px-3 py-3 sm:px-5 sm:py-4"
                style={{ height: '100%', maxHeight: '100%' }}
                title="서울 25개 구 지도"
                selectedId={selectedDistrict}
                selectedFill="#d8f4e9"
                hoverFill="#eef8f2"
                lineColor="#8b9586"
                lineOpacity={0.78}
                focusStroke="#059669"
                showLabels
                onDistrictClick={(district) => setSelectedDistrict(district.name)}
              />
            </div>
          </div>

          <div className="flex min-h-0 flex-col rounded-2xl border border-border/50 bg-card p-4 shadow-sm">
            <h3 className="mb-3 shrink-0 text-sm font-semibold text-foreground">선택 구</h3>
            <div className="min-h-0 flex-1 space-y-3 overflow-hidden">
              <div>
                <div className="text-xl font-bold text-foreground">{selectedDistrict || '구를 선택하세요'}</div>
                <div className="text-sm text-muted-foreground">
                  {selectedSummary
                    ? `${selectedSummary.row_count.toLocaleString()}개 행 기준`
                    : selectedDistrict
                      ? '현재 조건에 맞는 데이터 없음'
                      : '지도에서 확인할 구를 클릭하세요'}
                </div>
              </div>

              {selectedSummary ? (
                <>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div className="bg-secondary/30 rounded-xl p-2.5">
                      <div className="text-xs text-muted-foreground">현재 평균</div>
                      <div className="font-bold">{selectedSummary.current_vacancy_rate}%</div>
                    </div>
                    <div className="bg-primary/10 rounded-xl p-2.5">
                      <div className="text-xs text-muted-foreground">3개월 후</div>
                      <div className="font-bold text-primary">{selectedSummary.predicted_vacancy_rate_3m}%</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div className="bg-orange-50 dark:bg-orange-950/20 rounded-xl p-2.5">
                      <div className="text-xs text-muted-foreground">변화</div>
                      <div className="font-bold text-orange-600">{selectedSummary.change_3m > 0 ? '+' : ''}{selectedSummary.change_3m}%p</div>
                    </div>
                    <div className={`rounded-xl border p-2.5 ${riskClass(selectedSummary.risk)}`}>
                      <div className="text-xs">위험도</div>
                      <div className="font-bold">{selectedSummary.risk}</div>
                    </div>
                  </div>

                  <div className="border-t border-border/50 pt-3">
                    <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-foreground">
                      <Building2 className="w-4 h-4 text-primary" />
                      예측 상위 상권
                    </div>
                    <div className="space-y-1.5">
                      {selectedSummary.top_markets.slice(0, 4).map((market) => (
                        <button
                          key={market.id}
                          onClick={() => navigate(`/search/${market.id}`)}
                          className="w-full rounded-xl border border-border/50 bg-secondary/20 p-2.5 text-left text-sm transition-colors hover:border-primary/40 hover:bg-primary/5"
                        >
                          <div className="font-semibold text-foreground">{market.market_name}</div>
                          <div className="text-xs text-muted-foreground">{market.building_type_label} · {market.business_type}</div>
                          <div className="mt-1 text-xs text-primary">3개월 후 {market.predicted_vacancy_rate_3m}%</div>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <div className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
                  {selectedDistrict
                    ? '이 구는 현재 CSV 최신 시점에 예측 가능한 행이 없습니다. 지도 클릭은 가능하지만 지표는 표시하지 않습니다.'
                    : '지도에서 구를 선택하면 현재 평균, 3개월 후 예측, 위험도와 상권 목록을 표시합니다.'}
                </div>
              )}
            </div>

            <div className="mt-3 shrink-0 border-t border-border/50 pt-3">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Navigation className="w-4 h-4 text-primary" />
                {loading ? '구별 예측 불러오는 중' : `데이터 포함 구 ${districts.length}개 · ${districtRows.toLocaleString()}행`}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
