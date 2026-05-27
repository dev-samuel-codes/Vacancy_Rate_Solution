import { useState, useMemo } from 'react';
import { Settings, TrendingDown, BarChart3, DollarSign } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  LineChart, Line
} from 'recharts';

const regionData: Record<string, Array<{ name: string; rate: number; stores: number }>> = {
  '서울': [
    { name: '강남구', rate: 24.1, stores: 2340 },
    { name: '강동구', rate: 10.9, stores: 876 },
    { name: '강북구', rate: 7.2, stores: 423 },
    { name: '강서구', rate: 8.9, stores: 756 },
    { name: '관악구', rate: 8.6, stores: 678 },
    { name: '광진구', rate: 9.8, stores: 654 },
    { name: '구로구', rate: 10.2, stores: 634 },
    { name: '금천구', rate: 11.8, stores: 412 },
    { name: '노원구', rate: 5.4, stores: 612 },
    { name: '도봉구', rate: 6.8, stores: 398 },
    { name: '동대문구', rate: 16.2, stores: 890 },
    { name: '동작구', rate: 9.7, stores: 567 },
    { name: '마포구', rate: 19.6, stores: 1120 },
    { name: '서대문구', rate: 14.8, stores: 723 },
    { name: '서초구', rate: 17.3, stores: 1230 },
    { name: '성동구', rate: 12.4, stores: 720 },
    { name: '성북구', rate: 11.5, stores: 678 },
    { name: '송파구', rate: 13.8, stores: 1450 },
    { name: '양천구', rate: 7.3, stores: 489 },
    { name: '영등포구', rate: 20.4, stores: 1340 },
    { name: '용산구', rate: 15.7, stores: 860 },
    { name: '은평구', rate: 9.1, stores: 534 },
    { name: '종로구', rate: 18.5, stores: 1240 },
    { name: '중구', rate: 22.3, stores: 980 },
    { name: '중랑구', rate: 8.3, stores: 542 },
  ],
  '부산': [
    { name: '해운대구', rate: 13.2, stores: 1240 },
    { name: '수영구', rate: 11.5, stores: 890 },
    { name: '남구', rate: 10.8, stores: 780 },
    { name: '부산진구', rate: 12.4, stores: 1120 },
    { name: '동래구', rate: 9.8, stores: 650 },
    { name: '사하구', rate: 11.2, stores: 720 },
    { name: '연제구', rate: 10.5, stores: 580 },
    { name: '중구', rate: 13.5, stores: 640 },
  ],
  '대구': [
    { name: '수성구', rate: 11.3, stores: 920 },
    { name: '중구', rate: 14.2, stores: 680 },
    { name: '동구', rate: 9.7, stores: 540 },
    { name: '달서구', rate: 10.5, stores: 850 },
    { name: '북구', rate: 9.9, stores: 720 },
  ],
  '인천': [
    { name: '남동구', rate: 12.8, stores: 1050 },
    { name: '연수구', rate: 11.4, stores: 820 },
    { name: '부평구', rate: 13.1, stores: 950 },
    { name: '계양구', rate: 10.2, stores: 680 },
    { name: '서구', rate: 11.8, stores: 890 },
  ],
  '광주': [
    { name: '서구', rate: 10.5, stores: 720 },
    { name: '북구', rate: 9.8, stores: 650 },
    { name: '동구', rate: 11.2, stores: 580 },
    { name: '남구', rate: 10.1, stores: 620 },
  ],
  '대전': [
    { name: '서구', rate: 10.8, stores: 680 },
    { name: '유성구', rate: 9.5, stores: 720 },
    { name: '중구', rate: 11.4, stores: 520 },
    { name: '동구', rate: 10.2, stores: 590 },
  ],
  '울산': [
    { name: '남구', rate: 9.2, stores: 580 },
    { name: '중구', rate: 8.7, stores: 420 },
    { name: '동구', rate: 10.1, stores: 510 },
    { name: '북구', rate: 8.5, stores: 490 },
  ],
  '세종': [
    { name: '세종시', rate: 6.2, stores: 890 },
  ],
  '경기': [
    { name: '수원시 장안구', rate: 13.2, stores: 680 },
    { name: '수원시 권선구', rate: 14.1, stores: 720 },
    { name: '수원시 팔달구', rate: 13.5, stores: 590 },
    { name: '수원시 영통구', rate: 14.3, stores: 690 },
    { name: '성남시 수정구', rate: 13.8, stores: 620 },
    { name: '성남시 중원구', rate: 14.5, stores: 660 },
    { name: '성남시 분당구', rate: 14.6, stores: 670 },
    { name: '고양시 덕양구', rate: 12.2, stores: 810 },
    { name: '고양시 일산동구', rate: 12.8, stores: 520 },
    { name: '고양시 일산서구', rate: 12.6, stores: 490 },
    { name: '용인시 처인구', rate: 11.5, stores: 550 },
    { name: '용인시 기흥구', rate: 12.1, stores: 580 },
    { name: '용인시 수지구', rate: 12.3, stores: 520 },
    { name: '부천시', rate: 13.4, stores: 1420 },
    { name: '안산시 상록구', rate: 11.9, stores: 620 },
    { name: '안산시 단원구', rate: 12.3, stores: 580 },
    { name: '안양시 만안구', rate: 12.8, stores: 490 },
    { name: '안양시 동안구', rate: 13.1, stores: 530 },
  ],
  '강원': [
    { name: '춘천시', rate: 8.8, stores: 680 },
    { name: '원주시', rate: 9.2, stores: 720 },
    { name: '강릉시', rate: 7.9, stores: 580 },
    { name: '동해시', rate: 7.5, stores: 420 },
    { name: '속초시', rate: 8.2, stores: 380 },
  ],
  '충북': [
    { name: '청주시 상당구', rate: 7.8, stores: 450 },
    { name: '청주시 서원구', rate: 8.2, stores: 380 },
    { name: '청주시 흥덕구', rate: 8.5, stores: 420 },
    { name: '청주시 청원구', rate: 7.6, stores: 370 },
    { name: '충주시', rate: 7.5, stores: 520 },
  ],
  '충남': [
    { name: '천안시 동남구', rate: 8.4, stores: 580 },
    { name: '천안시 서북구', rate: 8.8, stores: 540 },
    { name: '아산시', rate: 7.8, stores: 680 },
    { name: '공주시', rate: 7.2, stores: 380 },
  ],
  '전북': [
    { name: '전주시 완산구', rate: 9.5, stores: 520 },
    { name: '전주시 덕진구', rate: 10.1, stores: 460 },
    { name: '익산시', rate: 8.9, stores: 620 },
    { name: '군산시', rate: 8.5, stores: 540 },
  ],
  '전남': [
    { name: '여수시', rate: 7.3, stores: 720 },
    { name: '순천시', rate: 6.8, stores: 580 },
    { name: '목포시', rate: 7.6, stores: 490 },
  ],
  '경북': [
    { name: '포항시 남구', rate: 9.0, stores: 460 },
    { name: '포항시 북구', rate: 9.2, stores: 420 },
    { name: '경주시', rate: 8.4, stores: 650 },
    { name: '구미시', rate: 8.8, stores: 720 },
  ],
  '경남': [
    { name: '창원시 의창구', rate: 10.5, stores: 480 },
    { name: '창원시 성산구', rate: 10.8, stores: 420 },
    { name: '창원시 마산합포구', rate: 11.2, stores: 380 },
    { name: '창원시 마산회원구', rate: 10.6, stores: 350 },
    { name: '창원시 진해구', rate: 10.1, stores: 290 },
    { name: '김해시', rate: 9.9, stores: 980 },
    { name: '양산시', rate: 9.5, stores: 620 },
  ],
  '제주': [
    { name: '제주시', rate: 16.2, stores: 1580 },
    { name: '서귀포시', rate: 15.1, stores: 600 },
  ],
};

const regions = Object.keys(regionData);

export function SimulationPage() {
  const [selectedRegion, setSelectedRegion] = useState('서울');
  const [targetDistrict, setTargetDistrict] = useState('강남구');

  // 정책 변수들
  const [rentSupport, setRentSupport] = useState(30); // 임대료 지원율 (%)
  const [startupGrant, setStartupGrant] = useState(300); // 창업 지원금 (만원)
  const [taxReduction, setTaxReduction] = useState(20); // 세금 감면율 (%)
  const [remodelingGrant, setRemodelingGrant] = useState(500); // 리모델링 지원금 (만원)

  const currentDistricts = useMemo(
    () => regionData[selectedRegion] || [],
    [selectedRegion]
  );

  const selectedDistrict = useMemo(
    () => currentDistricts.find(d => d.name === targetDistrict) || currentDistricts[0],
    [currentDistricts, targetDistrict]
  );

  // 지역 변경 시 첫 번째 구로 자동 선택
  useMemo(() => {
    if (currentDistricts.length > 0 && !currentDistricts.find(d => d.name === targetDistrict)) {
      setTargetDistrict(currentDistricts[0].name);
    }
  }, [selectedRegion, currentDistricts, targetDistrict]);

  // AI 기반 정책 효과 예측 알고리즘
  const policyImpact = useMemo(() => {
    // 각 정책의 가중치 기반 공실률 감소 효과
    const rentEffect = rentSupport * 0.08; // 임대료 지원 1%당 0.08%p 감소
    const startupEffect = (startupGrant / 100) * 0.4; // 100만원당 0.4%p 감소
    const taxEffect = taxReduction * 0.05; // 세금 감면 1%당 0.05%p 감소
    const remodelingEffect = (remodelingGrant / 100) * 0.3; // 100만원당 0.3%p 감소

    const totalReduction = rentEffect + startupEffect + taxEffect + remodelingEffect;

    return {
      reduction: totalReduction,
      rentEffect,
      startupEffect,
      taxEffect,
      remodelingEffect
    };
  }, [rentSupport, startupGrant, taxReduction, remodelingGrant]);

  // 예상 결과 계산
  const predictedRate = Math.max(0, selectedDistrict.rate - policyImpact.reduction);

  // 월 소요 비용 추정 (상가 수 기반)
  const vacantStores = Math.round(selectedDistrict.stores * selectedDistrict.rate / 100);
  const monthlyCost = Math.round(
    (vacantStores * rentSupport * 50 / 100) + // 임대료 지원 (평균 월세 50만원 가정)
    (vacantStores * 0.2 * startupGrant) + // 창업 지원금 (20% 활용 가정)
    (vacantStores * taxReduction * 10 / 100) + // 세금 감면
    (vacantStores * 0.15 * remodelingGrant) // 리모델링 지원 (15% 활용 가정)
  ) / 10000; // 억원 단위

  // 3개월 예측 데이터
  const monthlyPrediction = useMemo(() => {
    const months = [];
    const monthlyDecline = policyImpact.reduction / 3;

    for (let i = 0; i <= 3; i++) {
      const rate = Math.max(0, selectedDistrict.rate - (monthlyDecline * i));
      months.push({
        month: i === 0 ? '현재' : `${i}개월`,
        공실률: parseFloat(rate.toFixed(1)),
        목표: parseFloat(predictedRate.toFixed(1)),
        id: `month-${i}`
      });
    }

    return months;
  }, [selectedDistrict.rate, policyImpact.reduction, predictedRate]);

  // 정책별 효과 비교
  const policyComparison = [
    { policy: '임대료 지원', effect: policyImpact.rentEffect.toFixed(2), color: '#3b82f6', id: 'rent' },
    { policy: '창업 지원금', effect: policyImpact.startupEffect.toFixed(2), color: '#8b5cf6', id: 'startup' },
    { policy: '세금 감면', effect: policyImpact.taxEffect.toFixed(2), color: '#10b981', id: 'tax' },
    { policy: '리모델링 지원', effect: policyImpact.remodelingEffect.toFixed(2), color: '#f59e0b', id: 'remodeling' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-background pt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">

        {/* Page header */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-3">
            <Settings className="w-5 h-5 text-primary" />
            <span className="text-sm text-primary font-medium">AI 기반 정책 효과 예측</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-3">정책 시뮬레이션</h1>
          <p className="text-muted-foreground">다양한 정책 조합을 통해 공실률 감소 효과를 실시간으로 예측합니다</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

          {/* Left: Policy Controls */}
          <div className="lg:col-span-2 space-y-5">

            {/* District Selection */}
            <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm">
              <h2 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-primary" />
                대상 지역 선택
              </h2>

              {/* Region Selection */}
              <div className="mb-3">
                <label className="text-xs text-muted-foreground mb-1 block">광역시/도</label>
                <select
                  value={selectedRegion}
                  onChange={(e) => setSelectedRegion(e.target.value)}
                  className="w-full h-10 rounded-xl border border-border/50 bg-background text-foreground text-sm px-3 focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  {regions.map((region) => (
                    <option key={region} value={region}>
                      {region}
                    </option>
                  ))}
                </select>
              </div>

              {/* District Selection */}
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">구/시</label>
                <select
                  value={targetDistrict}
                  onChange={(e) => setTargetDistrict(e.target.value)}
                  className="w-full h-10 rounded-xl border border-border/50 bg-background text-foreground text-sm px-3 focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  {currentDistricts.map((d) => (
                    <option key={d.name} value={d.name}>
                      {d.name} (현재 공실률 {d.rate}%)
                    </option>
                  ))}
                </select>
              </div>

              <div className="mt-4 p-3 bg-secondary/30 rounded-xl">
                <div className="text-xs text-muted-foreground mb-2">현재 상황</div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-muted-foreground">총 상가:</span>
                    <span className="ml-1 font-semibold text-foreground">{selectedDistrict.stores}개</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">공실:</span>
                    <span className="ml-1 font-semibold text-red-500">{vacantStores}개</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Policy Controls */}
            <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm">
              <h2 className="text-sm font-semibold text-foreground mb-6 flex items-center gap-2">
                <Settings className="w-4 h-4 text-primary" />
                정책 변수 설정
              </h2>

              <div className="space-y-6">
                {/* Rent Support */}
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="text-sm text-foreground font-medium">임대료 지원율</label>
                    <span className="text-sm font-bold text-primary">{rentSupport}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={70}
                    value={rentSupport}
                    onChange={(e) => setRentSupport(Number(e.target.value))}
                    className="w-full h-2 bg-secondary rounded-full appearance-none cursor-pointer accent-primary"
                  />
                  <div className="flex justify-between text-xs text-muted-foreground mt-1">
                    <span>0%</span><span>70%</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    공실 상가의 임대료 일부를 정부가 지원
                  </p>
                </div>

                {/* Startup Grant */}
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="text-sm text-foreground font-medium">창업 지원금</label>
                    <span className="text-sm font-bold text-primary">{startupGrant}만원</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1000}
                    step={50}
                    value={startupGrant}
                    onChange={(e) => setStartupGrant(Number(e.target.value))}
                    className="w-full h-2 bg-secondary rounded-full appearance-none cursor-pointer accent-primary"
                  />
                  <div className="flex justify-between text-xs text-muted-foreground mt-1">
                    <span>0만원</span><span>1,000만원</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    신규 창업자에게 지급하는 1회성 지원금
                  </p>
                </div>

                {/* Tax Reduction */}
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="text-sm text-foreground font-medium">세금 감면율</label>
                    <span className="text-sm font-bold text-primary">{taxReduction}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={50}
                    value={taxReduction}
                    onChange={(e) => setTaxReduction(Number(e.target.value))}
                    className="w-full h-2 bg-secondary rounded-full appearance-none cursor-pointer accent-primary"
                  />
                  <div className="flex justify-between text-xs text-muted-foreground mt-1">
                    <span>0%</span><span>50%</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    사업자 등록 후 2년간 지방세 감면
                  </p>
                </div>

                {/* Remodeling Grant */}
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="text-sm text-foreground font-medium">리모델링 지원금</label>
                    <span className="text-sm font-bold text-primary">{remodelingGrant}만원</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1500}
                    step={100}
                    value={remodelingGrant}
                    onChange={(e) => setRemodelingGrant(Number(e.target.value))}
                    className="w-full h-2 bg-secondary rounded-full appearance-none cursor-pointer accent-primary"
                  />
                  <div className="flex justify-between text-xs text-muted-foreground mt-1">
                    <span>0만원</span><span>1,500만원</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    공실 상가 인테리어 비용 지원
                  </p>
                </div>
              </div>
            </div>

            {/* Cost Summary */}
            <div className="bg-gradient-to-br from-orange-50 to-red-50 dark:from-orange-900/20 dark:to-red-900/20 border border-orange-200 dark:border-orange-800 rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-4">
                <DollarSign className="w-5 h-5 text-orange-600" />
                <h3 className="text-sm font-semibold text-foreground">월 예산 소요</h3>
              </div>
              <div className="text-3xl font-bold text-orange-600 mb-2">
                {monthlyCost.toFixed(1)}억원
              </div>
              <p className="text-xs text-muted-foreground">
                {selectedDistrict.name} 공실 상가 {vacantStores}개 대상 추정치
              </p>
            </div>

          </div>

          {/* Right: Results & Charts */}
          <div className="lg:col-span-3 space-y-6">

            {/* Prediction Summary */}
            <div className="bg-gradient-to-br from-primary/10 to-emerald-500/10 border border-primary/30 rounded-2xl p-6">
              <h2 className="text-sm font-semibold text-foreground mb-5">3개월 후 예상 결과</h2>

              <div className="grid grid-cols-3 gap-4 mb-5">
                <div className="text-center p-4 bg-card rounded-xl border border-border/30">
                  <div className="text-xs text-muted-foreground mb-1">현재 공실률</div>
                  <div className="text-2xl font-bold text-red-500">{selectedDistrict.rate}%</div>
                </div>
                <div className="text-center p-4 bg-card rounded-xl border border-border/30">
                  <div className="text-xs text-muted-foreground mb-1">예상 공실률</div>
                  <div className="text-2xl font-bold text-emerald-500">{predictedRate.toFixed(1)}%</div>
                </div>
                <div className="text-center p-4 bg-card rounded-xl border border-border/30">
                  <div className="text-xs text-muted-foreground mb-1">감소폭</div>
                  <div className="text-2xl font-bold text-primary">-{policyImpact.reduction.toFixed(1)}%p</div>
                </div>
              </div>

              <div className="flex items-center gap-2 p-4 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl border border-emerald-200 dark:border-emerald-800">
                <TrendingDown className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                <p className="text-sm text-emerald-800 dark:text-emerald-400">
                  현재 정책 조합으로 약 <strong>{Math.round((policyImpact.reduction / selectedDistrict.rate) * 100)}%</strong>의 공실률 개선 예상
                </p>
              </div>
            </div>

            {/* Monthly Trend Chart */}
            <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm">
              <h2 className="text-sm font-semibold text-foreground mb-5">월별 공실률 변화 예측</h2>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={monthlyPrediction}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} unit="%" domain={[0, Math.ceil(selectedDistrict.rate) + 2]} />
                  <Tooltip formatter={(v: number) => `${v}%`} />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="공실률"
                    stroke="#ef4444"
                    strokeWidth={2}
                    dot={{ r: 4 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="목표"
                    stroke="#10b981"
                    strokeWidth={2}
                    strokeDasharray="5 5"
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Policy Effect Comparison */}
            <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm">
              <h2 className="text-sm font-semibold text-foreground mb-5">정책별 효과 분석</h2>
              <div className="space-y-3">
                {policyComparison.map((p) => (
                  <div key={p.policy} className="flex items-center gap-3">
                    <div className="w-32 text-sm text-muted-foreground flex-shrink-0">{p.policy}</div>
                    <div className="flex-1 bg-secondary/30 rounded-full h-8 relative overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500 flex items-center justify-end pr-3"
                        style={{
                          width: `${Math.min((parseFloat(p.effect) / policyImpact.reduction) * 100, 100)}%`,
                          backgroundColor: p.color
                        }}
                      >
                        <span className="text-xs font-semibold text-white">
                          -{p.effect}%p
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
