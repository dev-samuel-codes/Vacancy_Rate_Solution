import { useEffect, useMemo, useState } from 'react';
import { BarChart3, DollarSign, Settings } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { ApiOptions, MarketPrediction, getMarkets, getOptions, getPrediction } from '../lib/api';

export function SimulationPage() {
  const [options, setOptions] = useState<ApiOptions | null>(null);
  const [marketGroup, setMarketGroup] = useState('');
  const [marketName, setMarketName] = useState('');
  const [buildingType, setBuildingType] = useState('');
  const [businessType, setBusinessType] = useState('');
  const [marketNames, setMarketNames] = useState<string[]>([]);
  const [baseline, setBaseline] = useState<MarketPrediction | null>(null);
  const [rentSupport, setRentSupport] = useState(30);
  const [startupGrant, setStartupGrant] = useState(300);
  const [taxReduction, setTaxReduction] = useState(20);
  const [remodelingGrant, setRemodelingGrant] = useState(500);
  const [error, setError] = useState('');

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
  }, [marketGroup, marketName, buildingType, businessType]);

  const policyImpact = useMemo(() => {
    const rentEffect = rentSupport * 0.03;
    const startupEffect = (startupGrant / 100) * 0.12;
    const taxEffect = taxReduction * 0.02;
    const remodelingEffect = (remodelingGrant / 100) * 0.08;
    return {
      rentEffect,
      startupEffect,
      taxEffect,
      remodelingEffect,
      reduction: rentEffect + startupEffect + taxEffect + remodelingEffect,
    };
  }, [rentSupport, startupGrant, taxReduction, remodelingGrant]);

  const baseRate = baseline?.predicted_vacancy_rate_3m || 0;
  const simulatedRate = Math.max(0, baseRate - policyImpact.reduction);
  const targetStores = baseline?.store_count || 0;
  const impactedStores = Math.round(targetStores * (baseline?.current_vacancy_rate || 0) / 100);
  const monthlyCost = ((impactedStores * rentSupport * 50 / 100) + (impactedStores * 0.05 * startupGrant) + (impactedStores * taxReduction * 5 / 100) + (impactedStores * 0.03 * remodelingGrant)) / 10000;

  const monthlyPrediction = [
    { month: '현재', 모델예측: baseline?.current_vacancy_rate || 0, 정책반영: baseline?.current_vacancy_rate || 0 },
    { month: '3개월', 모델예측: baseRate, 정책반영: Number(simulatedRate.toFixed(2)) },
  ];

  const sliders = [
    { label: '임대료 지원율', value: rentSupport, set: setRentSupport, min: 0, max: 70, step: 1, unit: '%' },
    { label: '창업 지원금', value: startupGrant, set: setStartupGrant, min: 0, max: 1000, step: 50, unit: '만원' },
    { label: '세금 감면율', value: taxReduction, set: setTaxReduction, min: 0, max: 50, step: 1, unit: '%' },
    { label: '리모델링 지원금', value: remodelingGrant, set: setRemodelingGrant, min: 0, max: 1500, step: 100, unit: '만원' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-background pt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-3">
            <Settings className="w-5 h-5 text-primary" />
            <span className="text-sm text-primary font-medium">모델 기준 정책 효과 시뮬레이션</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-3">정책 시뮬레이션</h1>
          <p className="text-muted-foreground">
            저장된 모델의 3개월 예측값을 기준선으로 두고, 정책 변수의 가정 효과만 별도로 반영합니다.
          </p>
        </div>

        {error && <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="lg:col-span-2 space-y-5">
            <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm">
              <h2 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-primary" />
                대상 상권 선택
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
              <div className="mt-4 p-3 bg-secondary/30 rounded-xl text-sm">
                기준선: 현재 {baseline?.current_vacancy_rate ?? '-'}% · 모델 3개월 예측 {baseline?.predicted_vacancy_rate_3m ?? '-'}%
              </div>
            </div>

            <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm">
              <h2 className="text-sm font-semibold text-foreground mb-6 flex items-center gap-2">
                <Settings className="w-4 h-4 text-primary" />
                정책 변수 설정
              </h2>
              <div className="space-y-6">
                {sliders.map((slider) => (
                  <div key={slider.label}>
                    <div className="flex justify-between items-center mb-2">
                      <label className="text-sm text-foreground font-medium">{slider.label}</label>
                      <span className="text-sm font-bold text-primary">{slider.value}{slider.unit}</span>
                    </div>
                    <input
                      type="range"
                      min={slider.min}
                      max={slider.max}
                      step={slider.step}
                      value={slider.value}
                      onChange={(event) => slider.set(Number(event.target.value))}
                      className="w-full h-2 bg-secondary rounded-full appearance-none cursor-pointer accent-primary"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-gradient-to-br from-orange-50 to-red-50 dark:from-orange-900/20 dark:to-red-900/20 border border-orange-200 dark:border-orange-800 rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-4">
                <DollarSign className="w-5 h-5 text-orange-600" />
                <h3 className="text-sm font-semibold text-foreground">월 예산 소요 추정</h3>
              </div>
              <div className="text-3xl font-bold text-orange-600 mb-2">{monthlyCost.toFixed(1)}억원</div>
              <p className="text-xs text-muted-foreground">{baseline?.market_name || '-'} {businessType} 기준 가정치</p>
            </div>
          </div>

          <div className="lg:col-span-3 space-y-6">
            <div className="bg-gradient-to-br from-primary/10 to-emerald-500/10 border border-primary/30 rounded-2xl p-6">
              <h2 className="text-sm font-semibold text-foreground mb-5">3개월 후 예상 결과</h2>
              <div className="grid grid-cols-3 gap-4 mb-5">
                <div className="text-center p-4 bg-card rounded-xl border border-border/30">
                  <div className="text-xs text-muted-foreground mb-1">모델 기준선</div>
                  <div className="text-2xl font-bold text-red-500">{baseRate.toFixed(2)}%</div>
                </div>
                <div className="text-center p-4 bg-card rounded-xl border border-border/30">
                  <div className="text-xs text-muted-foreground mb-1">정책 반영</div>
                  <div className="text-2xl font-bold text-emerald-500">{simulatedRate.toFixed(2)}%</div>
                </div>
                <div className="text-center p-4 bg-card rounded-xl border border-border/30">
                  <div className="text-xs text-muted-foreground mb-1">가정 감소폭</div>
                  <div className="text-2xl font-bold text-primary">-{policyImpact.reduction.toFixed(2)}%p</div>
                </div>
              </div>
            </div>

            <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm">
              <h2 className="text-sm font-semibold text-foreground mb-5">모델 기준선과 정책 시나리오</h2>
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={monthlyPrediction}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} unit="%" />
                  <Tooltip formatter={(value: number) => `${value}%`} />
                  <Legend />
                  <Line type="monotone" dataKey="모델예측" stroke="#ef4444" strokeWidth={2} dot={{ r: 4 }} />
                  <Line type="monotone" dataKey="정책반영" stroke="#10b981" strokeWidth={2} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
