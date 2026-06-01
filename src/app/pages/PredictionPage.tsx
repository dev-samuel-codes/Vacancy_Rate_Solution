import { useEffect, useMemo, useState } from 'react';
import { BarChart3, Calendar, TrendingUp } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from 'recharts';
import { ApiOptions, MarketPrediction, getMarkets, getOptions, getPrediction } from '../lib/api';

function riskClass(risk: string) {
  if (risk === '높음') return 'text-red-500 bg-red-100 dark:bg-red-900/30 border-red-200 dark:border-red-800';
  if (risk === '보통') return 'text-yellow-600 bg-yellow-100 dark:bg-yellow-900/30 border-yellow-200 dark:border-yellow-800';
  return 'text-emerald-600 bg-emerald-100 dark:bg-emerald-900/30 border-emerald-200 dark:border-emerald-800';
}

function niceStep(rawStep: number) {
  const steps = [0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10];
  return steps.find((step) => step >= rawStep) || 10;
}

function buildDynamicPercentAxis(values: number[]) {
  if (!values.length) {
    return { domain: [0, 1] as [number, number], ticks: [0, 0.25, 0.5, 0.75, 1] };
  }

  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  const span = Math.max(maxValue - minValue, 0.1);
  const step = niceStep(span / 4);
  const padding = step * 2;
  const lower = Math.max(0, Math.floor((minValue - padding) / step) * step);
  let upper = Math.ceil((maxValue + padding) / step) * step;

  if (upper - lower < step * 4) {
    upper = lower + step * 4;
  }

  const tickCount = Math.round((upper - lower) / step);
  const ticks = Array.from({ length: tickCount + 1 }, (_, index) =>
    Number((lower + step * index).toFixed(2))
  );

  return {
    domain: [Number(lower.toFixed(2)), Number(upper.toFixed(2))] as [number, number],
    ticks,
  };
}

export function PredictionPage() {
  const [options, setOptions] = useState<ApiOptions | null>(null);
  const [marketGroup, setMarketGroup] = useState('');
  const [marketName, setMarketName] = useState('');
  const [buildingType, setBuildingType] = useState('');
  const [businessType, setBusinessType] = useState('');
  const [prediction, setPrediction] = useState<MarketPrediction | null>(null);
  const [comparison, setComparison] = useState<MarketPrediction[]>([]);
  const [marketNames, setMarketNames] = useState<string[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    getOptions()
      .then((data) => {
        setOptions(data);
        setMarketGroup(data.defaults.market_group);
        setMarketName(data.defaults.market_name);
        setBuildingType(data.defaults.building_type_label);
        setBusinessType(data.defaults.business_type);
      })
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    if (!options || !marketGroup) return;
    getMarkets({ market_group: marketGroup, limit: 100 })
      .then((data) => {
        const names = Array.from(new Set(data.items.map((item) => item.market_name))).sort();
        setMarketNames(names);
        if (!names.includes(marketName)) {
          setMarketName(names[0] || '');
        }
      })
      .catch((err) => setError(err.message));
  }, [options, marketGroup]);

  useEffect(() => {
    if (!marketGroup || !marketName || !buildingType || !businessType) return;
    getPrediction({
      market_group: marketGroup,
      market_name: marketName,
      building_type_label: buildingType,
      business_type: businessType,
    })
      .then((data) => {
        setPrediction(data);
        setError('');
      })
      .catch((err) => setError(err.message));

    getMarkets({
      market_group: marketGroup,
      market_name: marketName,
      building_type_label: buildingType,
      limit: 20,
    })
      .then((data) => setComparison(data.items.slice(0, 10)))
      .catch(() => setComparison([]));
  }, [marketGroup, marketName, buildingType, businessType]);

  const trend = useMemo(() => {
    if (!prediction) return [];
    const halfway = Number(((prediction.current_vacancy_rate + prediction.predicted_vacancy_rate_3m) / 2).toFixed(2));
    return [
      { period: '현재', value: prediction.current_vacancy_rate },
      { period: '1.5개월', value: halfway },
      { period: '3개월', value: prediction.predicted_vacancy_rate_3m },
    ];
  }, [prediction]);
  const trendAxis = useMemo(
    () => buildDynamicPercentAxis(trend.map((item) => item.value)),
    [trend]
  );
  const trendChange = prediction ? Number((prediction.predicted_vacancy_rate_3m - prediction.current_vacancy_rate).toFixed(2)) : 0;

  const comparisonData = comparison.map((item) => ({
    name: item.business_type,
    현재: item.current_vacancy_rate,
    '3개월후': item.predicted_vacancy_rate_3m,
  }));

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-background pt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="w-5 h-5 text-primary" />
            <span className="text-sm text-primary font-medium">저장 모델 기반 미래 분석</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-3">서울 상권 공실률 예측</h1>
          <p className="text-muted-foreground">
            저장된 원래 모델이 산출한 서울 상권·상가유형·업종 조합의 3개월 후 공실률을 보여줍니다.
          </p>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            API 연결 또는 선택 조건을 확인하세요: {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <div className="lg:col-span-1">
            <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm sticky top-24">
              <h2 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-primary" />
                예측 조건
              </h2>

              <div className="space-y-3">
                <select value={marketGroup} onChange={(event) => setMarketGroup(event.target.value)} className="w-full h-10 rounded-xl border border-border/50 bg-background text-foreground text-sm px-3">
                  {options?.market_groups.map((value) => <option key={value} value={value}>{value}</option>)}
                </select>
                <select value={marketName} onChange={(event) => setMarketName(event.target.value)} className="w-full h-10 rounded-xl border border-border/50 bg-background text-foreground text-sm px-3">
                  {marketNames.map((value) => <option key={value} value={value}>{value}</option>)}
                </select>
                <select value={buildingType} onChange={(event) => setBuildingType(event.target.value)} className="w-full h-10 rounded-xl border border-border/50 bg-background text-foreground text-sm px-3">
                  {options?.building_type_labels.map((value) => <option key={value} value={value}>{value}</option>)}
                </select>
                <select value={businessType} onChange={(event) => setBusinessType(event.target.value)} className="w-full h-10 rounded-xl border border-border/50 bg-background text-foreground text-sm px-3">
                  {options?.business_types.map((value) => <option key={value} value={value}>{value}</option>)}
                </select>
              </div>

              {prediction && (
                <div className="space-y-3 mt-5">
                  <div className="p-3 bg-secondary/30 rounded-xl">
                    <div className="text-xs text-muted-foreground mb-1">현재 공실률</div>
                    <div className="text-2xl font-bold text-foreground">{prediction.current_vacancy_rate}%</div>
                  </div>
                  <div className="p-3 bg-primary/10 rounded-xl border border-primary/20">
                    <div className="text-xs text-muted-foreground mb-1">3개월 후 모델 예측</div>
                    <div className="text-2xl font-bold text-primary">{prediction.predicted_vacancy_rate_3m}%</div>
                  </div>
                  <div className={`p-3 rounded-xl border ${riskClass(prediction.risk)}`}>
                    <div className="text-xs mb-1">위험도 평가</div>
                    <div className="text-lg font-bold">{prediction.risk}</div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-2 space-y-6">
            <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 mb-5">
                <h2 className="text-sm font-semibold text-foreground">
                  {prediction ? `${prediction.market_name} ${prediction.business_type} 예측` : '예측값 대기'}
                </h2>
                {prediction && (
                  <div className="rounded-lg bg-secondary/50 px-3 py-1.5 text-xs text-muted-foreground">
                    Y축 {trendAxis.domain[0]}%~{trendAxis.domain[1]}% · 변화 {trendChange > 0 ? '+' : ''}{trendChange}%p
                  </div>
                )}
              </div>
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={trend}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                  <YAxis
                    domain={trendAxis.domain}
                    ticks={trendAxis.ticks}
                    tick={{ fontSize: 11 }}
                    tickFormatter={(value: number) => `${value}%`}
                    width={44}
                  />
                  <Tooltip
                    formatter={(value: number) => [`${Number(value).toFixed(2)}%`, '공실률']}
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '10px',
                      color: 'hsl(var(--foreground))',
                    }}
                  />
                  <Line type="monotone" dataKey="value" stroke="#ef4444" strokeWidth={3} dot={{ r: 5, fill: '#ef4444' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm">
              <h2 className="text-sm font-semibold text-foreground mb-5">같은 상권의 업종별 예측 비교</h2>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={comparisonData}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} height={70} angle={-30} textAnchor="end" />
                  <YAxis tick={{ fontSize: 11 }} unit="%" />
                  <Tooltip formatter={(value: number) => `${value}%`} />
                  <Legend />
                  <Bar dataKey="현재" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="3개월후" fill="#ef4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm">
              <h2 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-primary" />
                입력 데이터 지표
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                <div className="rounded-xl bg-secondary/30 p-3">
                  <div className="text-xs text-muted-foreground">임대료</div>
                  <div className="font-semibold">{prediction?.monthly_rent_per_sqm.toLocaleString() || '-'}천원/m2</div>
                </div>
                <div className="rounded-xl bg-secondary/30 p-3">
                  <div className="text-xs text-muted-foreground">업종 사업체</div>
                  <div className="font-semibold">{prediction?.store_count.toLocaleString() || '-'}개</div>
                </div>
                <div className="rounded-xl bg-secondary/30 p-3">
                  <div className="text-xs text-muted-foreground">생존율</div>
                  <div className="font-semibold">{prediction ? `${(prediction.survival_rate_over_1_year * 100).toFixed(1)}%` : '-'}</div>
                </div>
                <div className="rounded-xl bg-secondary/30 p-3">
                  <div className="text-xs text-muted-foreground">출처</div>
                  <div className="font-semibold">{prediction?.source || '-'}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
