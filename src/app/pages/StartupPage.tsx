import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { Lightbulb, MapPin, TrendingUp, DollarSign, Users, AlertCircle, CheckCircle, Target, Zap } from 'lucide-react';
import {
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend
} from 'recharts';
import { Badge } from '../components/ui/badge';
import { useAuth } from '../components/AuthProvider';

const regionData: Record<string, Array<{ name: string; avgSales: number; rent: number; footTraffic: number; competition: number }>> = {
  '서울': [
    { name: '강남구', avgSales: 4200, rent: 350, footTraffic: 2500, competition: 85 },
    { name: '마포구', avgSales: 3800, rent: 320, footTraffic: 2200, competition: 80 },
    { name: '송파구', avgSales: 3500, rent: 280, footTraffic: 2000, competition: 75 },
    { name: '강동구', avgSales: 2900, rent: 240, footTraffic: 1600, competition: 68 },
    { name: '서초구', avgSales: 3900, rent: 340, footTraffic: 2300, competition: 82 },
    { name: '종로구', avgSales: 3600, rent: 300, footTraffic: 2100, competition: 78 },
  ],
  '부산': [
    { name: '해운대구', avgSales: 3000, rent: 240, footTraffic: 1700, competition: 68 },
    { name: '수영구', avgSales: 2700, rent: 210, footTraffic: 1500, competition: 65 },
    { name: '남구', avgSales: 2500, rent: 190, footTraffic: 1300, competition: 60 },
    { name: '부산진구', avgSales: 2800, rent: 220, footTraffic: 1600, competition: 67 },
    { name: '연제구', avgSales: 2600, rent: 200, footTraffic: 1400, competition: 63 },
    { name: '중구', avgSales: 2700, rent: 215, footTraffic: 1550, competition: 66 },
  ],
  '대구': [
    { name: '수성구', avgSales: 2600, rent: 200, footTraffic: 1400, competition: 62 },
    { name: '중구', avgSales: 2400, rent: 180, footTraffic: 1200, competition: 58 },
    { name: '달서구', avgSales: 2500, rent: 190, footTraffic: 1350, competition: 60 },
    { name: '북구', avgSales: 2450, rent: 185, footTraffic: 1300, competition: 59 },
  ],
  '인천': [
    { name: '남동구', avgSales: 2800, rent: 220, footTraffic: 1500, competition: 65 },
    { name: '연수구', avgSales: 2700, rent: 210, footTraffic: 1450, competition: 63 },
    { name: '부평구', avgSales: 2600, rent: 200, footTraffic: 1400, competition: 64 },
    { name: '서구', avgSales: 2650, rent: 205, footTraffic: 1425, competition: 63 },
  ],
  '광주': [
    { name: '서구', avgSales: 2400, rent: 180, footTraffic: 1200, competition: 58 },
    { name: '북구', avgSales: 2300, rent: 170, footTraffic: 1150, competition: 56 },
    { name: '동구', avgSales: 2200, rent: 160, footTraffic: 1100, competition: 55 },
    { name: '남구', avgSales: 2350, rent: 175, footTraffic: 1175, competition: 57 },
  ],
  '대전': [
    { name: '서구', avgSales: 2500, rent: 190, footTraffic: 1300, competition: 60 },
    { name: '유성구', avgSales: 2600, rent: 200, footTraffic: 1400, competition: 62 },
    { name: '중구', avgSales: 2300, rent: 170, footTraffic: 1150, competition: 57 },
    { name: '동구', avgSales: 2400, rent: 180, footTraffic: 1250, competition: 59 },
  ],
  '울산': [
    { name: '남구', avgSales: 2400, rent: 180, footTraffic: 1250, competition: 58 },
    { name: '중구', avgSales: 2200, rent: 165, footTraffic: 1100, competition: 55 },
    { name: '동구', avgSales: 2300, rent: 175, footTraffic: 1200, competition: 57 },
    { name: '북구', avgSales: 2350, rent: 178, footTraffic: 1225, competition: 56 },
  ],
  '세종': [
    { name: '세종시', avgSales: 2700, rent: 210, footTraffic: 1450, competition: 63 },
  ],
  '경기': [
    { name: '수원시 장안구', avgSales: 3100, rent: 245, footTraffic: 1750, competition: 69 },
    { name: '수원시 권선구', avgSales: 3200, rent: 250, footTraffic: 1800, competition: 70 },
    { name: '수원시 팔달구', avgSales: 3150, rent: 248, footTraffic: 1775, competition: 69 },
    { name: '수원시 영통구', avgSales: 3250, rent: 255, footTraffic: 1825, competition: 71 },
    { name: '성남시 수정구', avgSales: 3000, rent: 235, footTraffic: 1700, competition: 68 },
    { name: '성남시 중원구', avgSales: 3100, rent: 245, footTraffic: 1750, competition: 69 },
    { name: '성남시 분당구', avgSales: 3200, rent: 250, footTraffic: 1800, competition: 70 },
    { name: '고양시 덕양구', avgSales: 2950, rent: 230, footTraffic: 1675, competition: 67 },
    { name: '고양시 일산동구', avgSales: 3000, rent: 235, footTraffic: 1700, competition: 68 },
    { name: '고양시 일산서구', avgSales: 3050, rent: 238, footTraffic: 1725, competition: 68 },
    { name: '용인시 처인구', avgSales: 2800, rent: 220, footTraffic: 1550, competition: 65 },
    { name: '용인시 기흥구', avgSales: 2900, rent: 225, footTraffic: 1600, competition: 66 },
    { name: '용인시 수지구', avgSales: 2950, rent: 230, footTraffic: 1650, competition: 67 },
    { name: '부천시', avgSales: 2800, rent: 220, footTraffic: 1550, competition: 65 },
    { name: '안산시 상록구', avgSales: 2700, rent: 210, footTraffic: 1500, competition: 64 },
    { name: '안산시 단원구', avgSales: 2750, rent: 215, footTraffic: 1525, competition: 64 },
    { name: '안양시 만안구', avgSales: 2850, rent: 223, footTraffic: 1575, competition: 65 },
    { name: '안양시 동안구', avgSales: 2900, rent: 227, footTraffic: 1610, competition: 66 },
  ],
  '강원': [
    { name: '춘천시', avgSales: 2100, rent: 155, footTraffic: 1000, competition: 52 },
    { name: '원주시', avgSales: 2200, rent: 160, footTraffic: 1050, competition: 54 },
    { name: '강릉시', avgSales: 2300, rent: 170, footTraffic: 1150, competition: 56 },
    { name: '동해시', avgSales: 2000, rent: 148, footTraffic: 950, competition: 50 },
    { name: '속초시', avgSales: 2150, rent: 158, footTraffic: 1025, competition: 53 },
  ],
  '충북': [
    { name: '청주시 상당구', avgSales: 2350, rent: 175, footTraffic: 1225, competition: 57 },
    { name: '청주시 서원구', avgSales: 2400, rent: 180, footTraffic: 1250, competition: 58 },
    { name: '청주시 흥덕구', avgSales: 2450, rent: 183, footTraffic: 1275, competition: 59 },
    { name: '청주시 청원구', avgSales: 2300, rent: 172, footTraffic: 1200, competition: 56 },
    { name: '충주시', avgSales: 2100, rent: 155, footTraffic: 1000, competition: 52 },
  ],
  '충남': [
    { name: '천안시 동남구', avgSales: 2450, rent: 185, footTraffic: 1275, competition: 59 },
    { name: '천안시 서북구', avgSales: 2500, rent: 190, footTraffic: 1300, competition: 60 },
    { name: '아산시', avgSales: 2300, rent: 170, footTraffic: 1150, competition: 56 },
    { name: '공주시', avgSales: 2050, rent: 150, footTraffic: 975, competition: 51 },
  ],
  '전북': [
    { name: '전주시 완산구', avgSales: 2350, rent: 177, footTraffic: 1210, competition: 57 },
    { name: '전주시 덕진구', avgSales: 2400, rent: 180, footTraffic: 1250, competition: 58 },
    { name: '익산시', avgSales: 2100, rent: 155, footTraffic: 1000, competition: 52 },
    { name: '군산시', avgSales: 2150, rent: 158, footTraffic: 1030, competition: 53 },
  ],
  '전남': [
    { name: '여수시', avgSales: 2300, rent: 170, footTraffic: 1150, competition: 56 },
    { name: '순천시', avgSales: 2200, rent: 160, footTraffic: 1050, competition: 54 },
    { name: '목포시', avgSales: 2250, rent: 165, footTraffic: 1100, competition: 55 },
  ],
  '경북': [
    { name: '포항시 남구', avgSales: 2350, rent: 175, footTraffic: 1180, competition: 57 },
    { name: '포항시 북구', avgSales: 2400, rent: 180, footTraffic: 1220, competition: 58 },
    { name: '경주시', avgSales: 2300, rent: 170, footTraffic: 1150, competition: 56 },
    { name: '구미시', avgSales: 2450, rent: 185, footTraffic: 1280, competition: 59 },
  ],
  '경남': [
    { name: '창원시 의창구', avgSales: 2550, rent: 195, footTraffic: 1340, competition: 61 },
    { name: '창원시 성산구', avgSales: 2600, rent: 200, footTraffic: 1380, competition: 62 },
    { name: '창원시 마산합포구', avgSales: 2500, rent: 190, footTraffic: 1310, competition: 60 },
    { name: '창원시 마산회원구', avgSales: 2550, rent: 193, footTraffic: 1330, competition: 61 },
    { name: '창원시 진해구', avgSales: 2480, rent: 188, footTraffic: 1290, competition: 59 },
    { name: '김해시', avgSales: 2500, rent: 190, footTraffic: 1300, competition: 60 },
    { name: '양산시', avgSales: 2450, rent: 185, footTraffic: 1270, competition: 59 },
  ],
  '제주': [
    { name: '제주시', avgSales: 2800, rent: 220, footTraffic: 1500, competition: 65 },
    { name: '서귀포시', avgSales: 2600, rent: 200, footTraffic: 1350, competition: 62 },
  ],
};

const regionKeys = Object.keys(regionData);

const industries = [
  { name: '분식', profitMargin: 35, initialCost: 3000, breakEven: 8, difficulty: 40 },
  { name: '카페', profitMargin: 25, initialCost: 5000, breakEven: 14, difficulty: 70 },
  { name: '음식점', profitMargin: 30, initialCost: 8000, breakEven: 18, difficulty: 60 },
  { name: '편의점', profitMargin: 20, initialCost: 6000, breakEven: 12, difficulty: 50 },
  { name: '치킨', profitMargin: 28, initialCost: 4500, breakEven: 10, difficulty: 55 },
  { name: '베이커리', profitMargin: 32, initialCost: 7000, breakEven: 16, difficulty: 65 },
];

const policies = [
  { name: '임대료 지원', amount: '월 최대 100만원', duration: '12개월', eligibility: '신규 창업자' },
  { name: '창업 지원금', amount: '최대 500만원', duration: '1회', eligibility: '소상공인' },
  { name: '세금 감면', amount: '지방세 50% 감면', duration: '24개월', eligibility: '전체' },
  { name: '리모델링 지원', amount: '최대 800만원', duration: '1회', eligibility: '공실 상가 입점자' },
];

export function StartupPage() {
  const navigate = useNavigate();
  const { isLoggedIn } = useAuth();

  const [selectedRegionKey, setSelectedRegionKey] = useState('서울');
  const [selectedDistrictName, setSelectedDistrictName] = useState('강남구');
  const [selectedIndustry, setSelectedIndustry] = useState(industries[0]);
  const [budget, setBudget] = useState(5000); // 만원 단위

  // 로그인 체크
  useEffect(() => {
    if (!isLoggedIn) {
      navigate('/login');
    }
  }, [isLoggedIn, navigate]);

  const currentDistricts = useMemo(
    () => regionData[selectedRegionKey] || [],
    [selectedRegionKey]
  );

  const selectedRegion = useMemo(
    () => currentDistricts.find(d => d.name === selectedDistrictName) || currentDistricts[0],
    [currentDistricts, selectedDistrictName]
  );

  // 지역 변경 시 첫 번째 구로 자동 선택
  useMemo(() => {
    if (currentDistricts.length > 0 && !currentDistricts.find(d => d.name === selectedDistrictName)) {
      setSelectedDistrictName(currentDistricts[0].name);
    }
  }, [selectedRegionKey, currentDistricts, selectedDistrictName]);

  // AI 기반 적합도 점수 계산
  const suitabilityScore = useMemo(() => {
    const budgetScore = Math.min((budget / selectedIndustry.initialCost) * 100, 100);
    const profitScore = selectedIndustry.profitMargin * 2;
    const competitionScore = 100 - selectedRegion.competition;
    const locationScore = (selectedRegion.footTraffic / 30);

    return Math.round((budgetScore + profitScore + competitionScore + locationScore) / 4);
  }, [selectedRegion, selectedIndustry, budget]);

  // 등급 계산
  const getGrade = (score: number) => {
    if (score >= 80) return { grade: 'A', color: 'text-emerald-600', bg: 'bg-emerald-100 border-emerald-200' };
    if (score >= 60) return { grade: 'B', color: 'text-blue-600', bg: 'bg-blue-100 border-blue-200' };
    if (score >= 40) return { grade: 'C', color: 'text-yellow-600', bg: 'bg-yellow-100 border-yellow-200' };
    return { grade: 'D', color: 'text-red-600', bg: 'bg-red-100 border-red-200' };
  };

  const gradeInfo = getGrade(suitabilityScore);

  // 예상 수익성 계산
  const estimatedRevenue = useMemo(() => {
    const monthlyRevenue = selectedRegion.avgSales;
    const monthlyProfit = monthlyRevenue * (selectedIndustry.profitMargin / 100);
    const monthlyCost = selectedRegion.rent + (monthlyRevenue * 0.3); // 인건비+재료비 30%
    const netProfit = monthlyProfit - monthlyCost;

    return {
      revenue: monthlyRevenue,
      profit: monthlyProfit,
      cost: monthlyCost,
      net: netProfit,
      breakEvenMonths: selectedIndustry.breakEven
    };
  }, [selectedRegion, selectedIndustry]);

  // 레이더 차트 데이터
  const radarData = [
    { factor: '수익성', value: selectedIndustry.profitMargin * 2, fullMark: 100, id: 'profitMargin' },
    { factor: '유동인구', value: Math.min((selectedRegion.footTraffic / 30), 100), fullMark: 100, id: 'footTraffic' },
    { factor: '경쟁강도', value: 100 - selectedRegion.competition, fullMark: 100, id: 'competition' },
    { factor: '초기비용', value: Math.max(100 - (selectedIndustry.initialCost / 100), 0), fullMark: 100, id: 'initialCost' },
    { factor: '진입난이도', value: 100 - selectedIndustry.difficulty, fullMark: 100, id: 'difficulty' },
  ];

  // 비교 차트 데이터
  const comparisonData = industries.map((ind, idx) => ({
    name: ind.name,
    수익성: ind.profitMargin,
    초기비용: ind.initialCost / 100,
    id: `industry-${idx}`
  }));

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-background pt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">

        {/* Page header */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-3">
            <Lightbulb className="w-5 h-5 text-primary" />
            <span className="text-sm text-primary font-medium">AI 기반 맞춤형 창업 컨설팅</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-3">나의 창업 도움받기</h1>
          <p className="text-muted-foreground">지역, 업종, 예산을 선택하면 AI가 최적의 창업 전략을 제시합니다</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

          {/* Left: Input Controls */}
          <div className="lg:col-span-2 space-y-5">

            {/* Region Selection */}
            <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm">
              <h2 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-primary" />
                창업 희망 지역
              </h2>

              {/* Region Selection */}
              <div className="mb-3">
                <label className="text-xs text-muted-foreground mb-1 block">광역시/도</label>
                <select
                  value={selectedRegionKey}
                  onChange={(e) => setSelectedRegionKey(e.target.value)}
                  className="w-full h-10 rounded-xl border border-border/50 bg-background text-foreground text-sm px-3 focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  {regionKeys.map((region) => (
                    <option key={region} value={region}>
                      {region}
                    </option>
                  ))}
                </select>
              </div>

              {/* District Selection */}
              <div className="mb-4">
                <label className="text-xs text-muted-foreground mb-1 block">구/시</label>
                <select
                  value={selectedDistrictName}
                  onChange={(e) => setSelectedDistrictName(e.target.value)}
                  className="w-full h-10 rounded-xl border border-border/50 bg-background text-foreground text-sm px-3 focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  {currentDistricts.map((d) => (
                    <option key={d.name} value={d.name}>{d.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-secondary/30 rounded-xl">
                  <div className="text-muted-foreground mb-1">평균 매출</div>
                  <div className="font-semibold text-foreground">{selectedRegion.avgSales}만원</div>
                </div>
                <div className="p-3 bg-secondary/30 rounded-xl">
                  <div className="text-muted-foreground mb-1">월세</div>
                  <div className="font-semibold text-foreground">{selectedRegion.rent}만원</div>
                </div>
                <div className="p-3 bg-secondary/30 rounded-xl">
                  <div className="text-muted-foreground mb-1">유동인구</div>
                  <div className="font-semibold text-foreground">{selectedRegion.footTraffic}명/시간</div>
                </div>
                <div className="p-3 bg-secondary/30 rounded-xl">
                  <div className="text-muted-foreground mb-1">경쟁강도</div>
                  <div className="font-semibold text-orange-600">{selectedRegion.competition}점</div>
                </div>
              </div>
            </div>

            {/* Industry Selection */}
            <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm">
              <h2 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
                <Target className="w-4 h-4 text-primary" />
                창업 희망 업종
              </h2>
              <select
                value={selectedIndustry.name}
                onChange={(e) => setSelectedIndustry(industries.find(i => i.name === e.target.value) || industries[0])}
                className="w-full h-10 rounded-xl border border-border/50 bg-background text-foreground text-sm px-3 focus:outline-none focus:ring-2 focus:ring-primary mb-4"
              >
                {industries.map((ind) => (
                  <option key={ind.name} value={ind.name}>{ind.name}</option>
                ))}
              </select>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between p-2 bg-secondary/30 rounded-lg">
                  <span className="text-muted-foreground">예상 수익률</span>
                  <span className="font-semibold text-emerald-600">{selectedIndustry.profitMargin}%</span>
                </div>
                <div className="flex justify-between p-2 bg-secondary/30 rounded-lg">
                  <span className="text-muted-foreground">초기 투자비용</span>
                  <span className="font-semibold text-foreground">{selectedIndustry.initialCost}만원</span>
                </div>
                <div className="flex justify-between p-2 bg-secondary/30 rounded-lg">
                  <span className="text-muted-foreground">손익분기 예상</span>
                  <span className="font-semibold text-foreground">{selectedIndustry.breakEven}개월</span>
                </div>
              </div>
            </div>

            {/* Budget Input */}
            <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm">
              <h2 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-primary" />
                보유 예산
              </h2>

              <div className="flex justify-between items-center mb-2">
                <label className="text-sm text-foreground font-medium">창업 가능 금액</label>
                <span className="text-sm font-bold text-primary">{budget.toLocaleString()}만원</span>
              </div>
              <input
                type="range"
                min={1000}
                max={20000}
                step={500}
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value))}
                className="w-full h-2 bg-secondary rounded-full appearance-none cursor-pointer accent-primary"
              />
              <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>1,000만원</span><span>20,000만원</span>
              </div>

              <div className="mt-4 p-3 bg-secondary/30 rounded-xl">
                <div className="text-xs text-muted-foreground mb-1">필요 금액 대비</div>
                <div className="flex items-center gap-2">
                  <div className="flex-1 bg-white dark:bg-gray-800 rounded-full h-2 overflow-hidden">
                    <div
                      className="h-full bg-primary transition-all duration-300"
                      style={{ width: `${Math.min((budget / selectedIndustry.initialCost) * 100, 100)}%` }}
                    />
                  </div>
                  <span className="text-xs font-semibold text-foreground whitespace-nowrap">
                    {Math.round((budget / selectedIndustry.initialCost) * 100)}%
                  </span>
                </div>
              </div>
            </div>

          </div>

          {/* Right: Analysis Results */}
          <div className="lg:col-span-3 space-y-6">

            {/* Suitability Score */}
            <div className="bg-gradient-to-br from-primary/10 to-emerald-500/10 border border-primary/30 rounded-2xl p-6">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <Zap className="w-4 h-4 text-primary" />
                  AI 입점 적합도 분석
                </h2>
                <Badge className={`${gradeInfo.bg} ${gradeInfo.color} border text-lg px-4 py-1 font-bold`}>
                  {gradeInfo.grade}등급
                </Badge>
              </div>

              <div className="text-center mb-6">
                <div className="text-5xl font-bold text-primary mb-2">{suitabilityScore}점</div>
                <p className="text-sm text-muted-foreground">
                  {suitabilityScore >= 80 && '매우 적합한 조건입니다. 적극 추천합니다!'}
                  {suitabilityScore >= 60 && suitabilityScore < 80 && '양호한 조건입니다. 신중한 준비 필요합니다.'}
                  {suitabilityScore >= 40 && suitabilityScore < 60 && '보통 수준입니다. 추가 검토가 필요합니다.'}
                  {suitabilityScore < 40 && '위험 요인이 있습니다. 재검토를 권장합니다.'}
                </p>
              </div>

              <ResponsiveContainer width="100%" height={250} key="suitability-radar">
                <RadarChart data={radarData}>
                  <PolarGrid />
                  <PolarAngleAxis dataKey="factor" tick={{ fontSize: 11 }} />
                  <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fontSize: 10 }} />
                  <Radar
                    name="적합도"
                    dataKey="value"
                    stroke="#10b981"
                    fill="#10b981"
                    fillOpacity={0.6}
                  />
                  <Tooltip />
                </RadarChart>
              </ResponsiveContainer>
            </div>

            {/* Revenue Prediction */}
            <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm">
              <h2 className="text-sm font-semibold text-foreground mb-5 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-primary" />
                예상 수익성 분석
              </h2>

              <div className="grid grid-cols-2 gap-3 mb-5">
                <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-200 dark:border-blue-800">
                  <div className="text-xs text-muted-foreground mb-1">월 예상 매출</div>
                  <div className="text-xl font-bold text-blue-600">{estimatedRevenue.revenue.toLocaleString()}만원</div>
                </div>
                <div className="p-4 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl border border-emerald-200 dark:border-emerald-800">
                  <div className="text-xs text-muted-foreground mb-1">월 순이익</div>
                  <div className="text-xl font-bold text-emerald-600">{estimatedRevenue.net.toLocaleString()}만원</div>
                </div>
                <div className="p-4 bg-orange-50 dark:bg-orange-900/20 rounded-xl border border-orange-200 dark:border-orange-800">
                  <div className="text-xs text-muted-foreground mb-1">월 운영비용</div>
                  <div className="text-xl font-bold text-orange-600">{estimatedRevenue.cost.toLocaleString()}만원</div>
                </div>
                <div className="p-4 bg-purple-50 dark:bg-purple-900/20 rounded-xl border border-purple-200 dark:border-purple-800">
                  <div className="text-xs text-muted-foreground mb-1">손익분기점</div>
                  <div className="text-xl font-bold text-purple-600">{estimatedRevenue.breakEvenMonths}개월</div>
                </div>
              </div>

              <div className="p-4 bg-gradient-to-r from-emerald-50 to-blue-50 dark:from-emerald-900/20 dark:to-blue-900/20 rounded-xl border border-emerald-200 dark:border-emerald-800">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle className="w-4 h-4 text-emerald-600" />
                  <span className="text-sm font-semibold text-foreground">예상 투자 회수 기간</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  초기 투자금 {selectedIndustry.initialCost.toLocaleString()}만원을 월 순이익 {estimatedRevenue.net.toLocaleString()}만원으로
                  약 <strong className="text-emerald-600">{Math.ceil(selectedIndustry.initialCost / Math.max(estimatedRevenue.net, 1))}개월</strong> 내 회수 가능 예상
                </p>
              </div>
            </div>

            {/* Policy Support */}
            <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm">
              <h2 className="text-sm font-semibold text-foreground mb-5 flex items-center gap-2">
                <Users className="w-4 h-4 text-primary" />
                받을 수 있는 정책 지원
              </h2>

              <div className="space-y-3">
                {policies.map((policy) => (
                  <div key={policy.name} className="p-4 bg-primary/5 rounded-xl border border-primary/20">
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="font-semibold text-sm text-foreground">{policy.name}</h3>
                      <Badge className="bg-primary/10 text-primary border-primary/20 text-xs">
                        {policy.eligibility}
                      </Badge>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-muted-foreground">지원 금액: </span>
                        <span className="font-semibold text-foreground">{policy.amount}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">지원 기간: </span>
                        <span className="font-semibold text-foreground">{policy.duration}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Risk Factors */}
            <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm">
              <h2 className="text-sm font-semibold text-foreground mb-5 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-orange-500" />
                주의해야 할 위험 요인
              </h2>

              <div className="space-y-3">
                {selectedRegion.competition > 75 && (
                  <div className="flex items-start gap-3 p-3 bg-orange-50 dark:bg-orange-900/20 rounded-xl border border-orange-200 dark:border-orange-800">
                    <AlertCircle className="w-4 h-4 text-orange-600 flex-shrink-0 mt-0.5" />
                    <div className="text-xs">
                      <strong className="text-orange-900 dark:text-orange-400">높은 경쟁 강도</strong>
                      <p className="text-orange-800 dark:text-orange-500 mt-1">
                        해당 지역은 경쟁이 매우 치열합니다. 차별화된 서비스나 메뉴 개발이 필수적입니다.
                      </p>
                    </div>
                  </div>
                )}
                {budget < selectedIndustry.initialCost && (
                  <div className="flex items-start gap-3 p-3 bg-red-50 dark:bg-red-900/20 rounded-xl border border-red-200 dark:border-red-800">
                    <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                    <div className="text-xs">
                      <strong className="text-red-900 dark:text-red-400">예산 부족</strong>
                      <p className="text-red-800 dark:text-red-500 mt-1">
                        현재 예산이 초기 투자비용보다 {(selectedIndustry.initialCost - budget).toLocaleString()}만원 부족합니다.
                        추가 자금 조달 또는 다른 업종 검토를 권장합니다.
                      </p>
                    </div>
                  </div>
                )}
                {selectedIndustry.difficulty > 60 && (
                  <div className="flex items-start gap-3 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-xl border border-yellow-200 dark:border-yellow-800">
                    <AlertCircle className="w-4 h-4 text-yellow-600 flex-shrink-0 mt-0.5" />
                    <div className="text-xs">
                      <strong className="text-yellow-900 dark:text-yellow-400">높은 진입 난이도</strong>
                      <p className="text-yellow-800 dark:text-yellow-500 mt-1">
                        해당 업종은 전문 기술이나 경험이 필요합니다. 충분한 교육과 준비 기간을 가지세요.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
