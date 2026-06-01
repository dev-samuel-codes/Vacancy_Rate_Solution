import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { AlertCircle, Database, MapPin, Search, TrendingUp } from 'lucide-react';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { getMarkets, getOptions, ApiOptions, MarketPrediction } from '../lib/api';

function riskClass(risk: string) {
  if (risk === '높음') return 'bg-red-100 text-red-700 border-red-200';
  if (risk === '보통') return 'bg-yellow-100 text-yellow-700 border-yellow-200';
  return 'bg-emerald-100 text-emerald-700 border-emerald-200';
}

export function SearchPage() {
  const navigate = useNavigate();
  const [options, setOptions] = useState<ApiOptions | null>(null);
  const [items, setItems] = useState<MarketPrediction[]>([]);
  const [query, setQuery] = useState('');
  const [marketGroup, setMarketGroup] = useState('');
  const [buildingType, setBuildingType] = useState('');
  const [businessType, setBusinessType] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getOptions()
      .then((data) => {
        setOptions(data);
        setMarketGroup(data.defaults.market_group);
        setBuildingType(data.defaults.building_type_label);
        setBusinessType(data.defaults.business_type);
      })
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    if (!options) return;
    setLoading(true);
    getMarkets({
      query,
      market_group: marketGroup,
      building_type_label: buildingType,
      business_type: businessType,
      limit: 60,
    })
      .then((data) => {
        setItems(data.items);
        setError('');
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [options, query, marketGroup, buildingType, businessType]);

  const marketGroups = options?.market_groups || [];
  const buildingTypes = options?.building_type_labels || [];
  const businessTypes = useMemo(() => options?.business_types.slice(0, 43) || [], [options]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-background pt-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-3">
            <Search className="w-5 h-5 text-primary" />
            <span className="text-sm text-primary font-medium">서울 상권 모델 데이터베이스</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-3">서울 상권 예측 검색</h1>
          <p className="text-muted-foreground">
            저장된 모델과 {options?.latest_date || '최신'} 기준 서울 상권 데이터를 연결해 3개월 후 공실률을 조회합니다.
          </p>
        </div>

        <div className="bg-card border border-border/50 rounded-2xl p-5 shadow-sm mb-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="relative md:col-span-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                placeholder="상권명, 업종 검색"
                className="pl-10 h-11 rounded-xl bg-background"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </div>
            <select value={marketGroup} onChange={(event) => setMarketGroup(event.target.value)} className="h-11 rounded-xl border border-border/50 bg-background px-3 text-sm">
              <option value="">상권 그룹 전체</option>
              {marketGroups.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
            <select value={buildingType} onChange={(event) => setBuildingType(event.target.value)} className="h-11 rounded-xl border border-border/50 bg-background px-3 text-sm">
              <option value="">상가 유형 전체</option>
              {buildingTypes.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
            <select value={businessType} onChange={(event) => setBusinessType(event.target.value)} className="h-11 rounded-xl border border-border/50 bg-background px-3 text-sm">
              <option value="">업종 전체</option>
              {businessTypes.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
          <div className="bg-card border border-border/50 rounded-xl p-4">
            <div className="text-xs text-muted-foreground mb-1">데이터 범위</div>
            <div className="font-semibold text-foreground">서울 전용</div>
          </div>
          <div className="bg-card border border-border/50 rounded-xl p-4">
            <div className="text-xs text-muted-foreground mb-1">현재 행 수</div>
            <div className="font-semibold text-foreground">{options?.current_row_count.toLocaleString() || '-'}건</div>
          </div>
          <div className="bg-card border border-border/50 rounded-xl p-4">
            <div className="text-xs text-muted-foreground mb-1">검색 결과</div>
            <div className="font-semibold text-foreground">{loading ? '조회 중' : `${items.length}건`}</div>
          </div>
        </div>

        {error && (
          <div className="mb-5 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle className="w-4 h-4" />
            백엔드 API 연결을 확인하세요: {error}
          </div>
        )}

        <div className="space-y-4">
          {items.map((item) => (
            <button
              key={item.id}
              onClick={() => navigate(`/search/${item.id}`)}
              className="w-full text-left bg-card border border-border/50 rounded-2xl p-5 shadow-sm hover:shadow-md hover:border-primary/30 transition-all"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <h3 className="font-semibold text-lg text-foreground">{item.market_name}</h3>
                    <Badge variant="outline">{item.market_group}</Badge>
                    <Badge className={riskClass(item.risk)}>{item.risk}</Badge>
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />서울</span>
                    <span>{item.building_type_label}</span>
                    <span>{item.business_type}</span>
                    <span>임대료 {item.monthly_rent_per_sqm.toLocaleString()}천원/m2</span>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3 min-w-[280px]">
                  <div className="rounded-xl bg-secondary/40 p-3 text-center">
                    <div className="text-xs text-muted-foreground">현재</div>
                    <div className="font-bold text-foreground">{item.current_vacancy_rate}%</div>
                  </div>
                  <div className="rounded-xl bg-primary/10 p-3 text-center">
                    <div className="text-xs text-muted-foreground">3개월 후</div>
                    <div className="font-bold text-primary">{item.predicted_vacancy_rate_3m}%</div>
                  </div>
                  <div className="rounded-xl bg-orange-50 p-3 text-center">
                    <div className="text-xs text-muted-foreground">변화</div>
                    <div className="font-bold text-orange-600">{item.change_3m > 0 ? '+' : ''}{item.change_3m}%p</div>
                  </div>
                </div>
              </div>
            </button>
          ))}

          {!loading && items.length === 0 && !error && (
            <div className="rounded-2xl border border-border/50 bg-card p-10 text-center text-muted-foreground">
              <Database className="w-8 h-8 mx-auto mb-3 text-primary" />
              조건에 맞는 서울 상권 데이터가 없습니다.
            </div>
          )}

          {loading && (
            <div className="rounded-2xl border border-border/50 bg-card p-10 text-center text-muted-foreground">
              <TrendingUp className="w-8 h-8 mx-auto mb-3 text-primary animate-pulse" />
              모델 예측값을 불러오는 중입니다.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
