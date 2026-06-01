import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { AlertCircle, CheckCircle, DollarSign, Lightbulb, MapPin, Target, TrendingUp } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from 'recharts';
import { Badge } from '../components/ui/badge';
import { useAuth } from '../components/AuthProvider';
import { ApiOptions, MarketPrediction, getMarkets, getOptions, getPrediction } from '../lib/api';

function grade(score: number) {
  if (score >= 80) return { label: 'A', className: 'text-emerald-600 bg-emerald-100 border-emerald-200' };
  if (score >= 60) return { label: 'B', className: 'text-blue-600 bg-blue-100 border-blue-200' };
  if (score >= 40) return { label: 'C', className: 'text-yellow-600 bg-yellow-100 border-yellow-200' };
  return { label: 'D', className: 'text-red-600 bg-red-100 border-red-200' };
}

export function StartupPage() {
  const navigate = useNavigate();
  const { isLoggedIn } = useAuth();
  const [options, setOptions] = useState<ApiOptions | null>(null);
  const [marketGroup, setMarketGroup] = useState('');
  const [marketName, setMarketName] = useState('');
  const [buildingType, setBuildingType] = useState('');
  const [businessType, setBusinessType] = useState('');
  const [marketNames, setMarketNames] = useState<string[]>([]);
  const [baseline, setBaseline] = useState<MarketPrediction | null>(null);
  const [alternatives, setAlternatives] = useState<MarketPrediction[]>([]);
  const [budget, setBudget] = useState(5000);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isLoggedIn) {
      navigate('/login');
    }
  }, [isLoggedIn, navigate]);

  useEffect(() => {
    getOptions().then((data) => {
      setOptions(data);
      setMarketGroup(data.defaults.market_group);
      setMarketName(data.defaults.market_name);
      setBuildingType(data.defaults.building_type_label);
      setBusinessType(data.defaults.business_type);
    }).catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    if (!options || !marketGroup) return;
    getMarkets({ market_group: marketGroup, limit: 100 }).then((data) => {
      const names = Array.from(new Set(data.items.map((item) => item.market_name))).sort();
      setMarketNames(names);
      if (!names.includes(marketName)) setMarketName(names[0] || '');
    }).catch((err) => setError(err.message));
  }, [options, marketGroup]);

  useEffect(() => {
    if (!marketGroup || !marketName || !buildingType || !businessType) return;
    getPrediction({
      market_group: marketGroup,
      market_name: marketName,
      building_type_label: buildingType,
      business_type: businessType,
    }).then((data) => {
      setBaseline(data);
      setError('');
    }).catch((err) => setError(err.message));

    getMarkets({
      market_group: marketGroup,
      market_name: marketName,
      building_type_label: buildingType,
      limit: 20,
    }).then((data) => setAlternatives(data.items.slice(0, 8))).catch(() => setAlternatives([]));
  }, [marketGroup, marketName, buildingType, businessType]);

  const suitability = useMemo(() => {
    if (!baseline) return 0;
    const vacancyScore = Math.max(0, 100 - baseline.predicted_vacancy_rate_3m * 4);
    const survivalScore = baseline.survival_rate_over_1_year * 100;
    const closureScore = Math.max(0, 100 - baseline.closure_frequency * 1000);
    const rentPressure = Math.min(baseline.monthly_rent_per_sqm / 1.5, 100);
    const budgetScore = Math.min((budget / Math.max(2500, baseline.monthly_rent_per_sqm * 70)) * 100, 100);
    return Math.round((vacancyScore + survivalScore + closureScore + budgetScore + (100 - rentPressure)) / 5);
  }, [baseline, budget]);

  const gradeInfo = grade(suitability);
  const estimated = useMemo(() => {
    if (!baseline) return { initialCost: 0, monthlyRent: 0, riskReserve: 0 };
    const monthlyRent = Math.round(baseline.monthly_rent_per_sqm * 30);
    const riskReserve = Math.round(monthlyRent * (baseline.predicted_vacancy_rate_3m / 10));
    const initialCost = Math.round(Math.max(2500, monthlyRent * 5 + riskReserve * 3));
    return { initialCost, monthlyRent, riskReserve };
  }, [baseline]);

  const radarData = [
    { factor: '공실 안정성', value: baseline ? Math.max(0, 100 - baseline.predicted_vacancy_rate_3m * 4) : 0 },
    { factor: '생존율', value: baseline ? baseline.survival_rate_over_1_year * 100 : 0 },
    { factor: '폐업 안정성', value: baseline ? Math.max(0, 100 - baseline.closure_frequency * 1000) : 0 },
    { factor: '예산 적합', value: Math.min((budget / Math.max(estimated.initialCost, 1)) * 100, 100) },
    { factor: '임대료 부담', value: baseline ? Math.max(0, 100 - baseline.monthly_rent_per_sqm / 1.5) : 0 },
  ];

  const comparisonData = alternatives.map((item) => ({
    name: item.business_type,
    예측공실률: item.predicted_vacancy_rate_3m,
    생존율: Number((item.survival_rate_over_1_year * 100).toFixed(1)),
  }));

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-background pt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-3">
            <Lightbulb className="w-5 h-5 text-primary" />
            <span className="text-sm text-primary font-medium">서울 상권 모델 기반 창업 판단</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-3">나의 창업 도움받기</h1>
          <p className="text-muted-foreground">
            전국 가상 지표 대신 서울 상권 데이터와 저장된 공실률 예측 모델로 업종 적합도를 계산합니다.
          </p>
        </div>

        {error && (
          <div className="mb-6 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle className="w-4 h-4" />
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="lg:col-span-2 space-y-5">
            <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm">
              <h2 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-primary" />
                창업 희망 상권
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select value={marketGroup} onChange={(event) => setMarketGroup(event.target.value)} className="h-10 rounded-xl border border-border/50 bg-background px-3 text-sm">
                  {options?.market_groups.map((value) => <option key={value} value={value}>{value}</option>)}
                </select>
                <select value={marketName} onChange={(event) => setMarketName(event.target.value)} className="h-10 rounded-xl border border-border/50 bg-background px-3 text-sm">
                  {marketNames.map((value) => <option key={value} value={value}>{value}</option>)}
                </select>
                <select value={buildingType} onChange={(event) => setBuildingType(event.target.value)} className="h-10 rounded-xl border border-border/50 bg-background px-3 text-sm">
                  {options?.building_type_labels.map((value) => <option key={value} value={value}>{value}</option>)}
                </select>
                <select value={businessType} onChange={(event) => setBusinessType(event.target.value)} className="h-10 rounded-xl border border-border/50 bg-background px-3 text-sm">
                  {options?.business_types.map((value) => <option key={value} value={value}>{value}</option>)}
                </select>
              </div>
            </div>

            <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm">
              <h2 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-primary" />
                보유 예산
              </h2>
              <div className="flex justify-between items-center mb-3">
                <span className="text-sm text-muted-foreground">창업 가능 예산</span>
                <span className="text-lg font-bold text-primary">{budget.toLocaleString()}만원</span>
              </div>
              <input
                type="range"
                min={1000}
                max={20000}
                step={500}
                value={budget}
                onChange={(event) => setBudget(Number(event.target.value))}
                className="w-full h-2 bg-secondary rounded-full appearance-none cursor-pointer accent-primary"
              />
            </div>

            <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm">
              <h2 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
                <Target className="w-4 h-4 text-primary" />
                모델 입력 기준
              </h2>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">현재 공실률</span><span className="font-semibold">{baseline?.current_vacancy_rate ?? '-'}%</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">3개월 후 예측</span><span className="font-semibold">{baseline?.predicted_vacancy_rate_3m ?? '-'}%</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">1년 이상 생존율</span><span className="font-semibold">{baseline ? `${(baseline.survival_rate_over_1_year * 100).toFixed(1)}%` : '-'}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">임대료 지표</span><span className="font-semibold">{baseline?.monthly_rent_per_sqm ?? '-'}천원/m2</span></div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-3 space-y-6">
            <div className="bg-gradient-to-br from-primary/10 to-emerald-500/10 border border-primary/30 rounded-2xl p-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-5">
                <div>
                  <h2 className="text-sm font-semibold text-foreground mb-1">창업 적합도</h2>
                  <p className="text-xs text-muted-foreground">{marketName} · {buildingType} · {businessType}</p>
                </div>
                <Badge className={`text-2xl px-5 py-3 border ${gradeInfo.className}`}>{gradeInfo.label}</Badge>
              </div>
              <div className="text-5xl font-bold text-primary mb-4">{suitability}점</div>
              <div className="grid grid-cols-3 gap-3 text-sm">
                <div className="rounded-xl bg-card p-4 border border-border/30">
                  <div className="text-xs text-muted-foreground">초기비용 추정</div>
                  <div className="font-bold">{estimated.initialCost.toLocaleString()}만원</div>
                </div>
                <div className="rounded-xl bg-card p-4 border border-border/30">
                  <div className="text-xs text-muted-foreground">월 임대료 지표</div>
                  <div className="font-bold">{estimated.monthlyRent.toLocaleString()}만원</div>
                </div>
                <div className="rounded-xl bg-card p-4 border border-border/30">
                  <div className="text-xs text-muted-foreground">위험 예비비</div>
                  <div className="font-bold">{estimated.riskReserve.toLocaleString()}만원</div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm">
                <h2 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-primary" />
                  적합도 구성
                </h2>
                <ResponsiveContainer width="100%" height={300}>
                  <RadarChart data={radarData}>
                    <PolarGrid />
                    <PolarAngleAxis dataKey="factor" tick={{ fontSize: 11 }} />
                    <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fontSize: 10 }} />
                    <Radar name="적합도" dataKey="value" stroke="#10b981" fill="#10b981" fillOpacity={0.55} />
                    <Tooltip formatter={(value: number) => `${value.toFixed(1)}점`} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm">
                <h2 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-primary" />
                  같은 상권 업종 비교
                </h2>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={comparisonData}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} angle={-30} textAnchor="end" height={70} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="예측공실률" fill="#ef4444" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="생존율" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm">
              <h2 className="text-sm font-semibold text-foreground mb-3">추천 해석</h2>
              <p className="text-sm text-muted-foreground leading-6">
                이 결과는 서울 상권 CSV의 최신 행과 저장된 공실률 예측 모델을 기준으로 계산했습니다.
                개별 매출, 유동인구 직접 측정치, 전국 지역 비교는 현재 데이터셋에 없으므로 표시하지 않습니다.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
