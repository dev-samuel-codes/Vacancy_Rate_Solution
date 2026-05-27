import { useParams, useNavigate } from 'react-router';
import { ArrowLeft, MapPin, TrendingUp, Users, DollarSign, Store, BarChart3, AlertCircle, Clock } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';

// Mock data - will be replaced with backend AI data
const mockAnalysisData = {
  location: {
    address: '서울 강남구 테헤란로 152',
    district: '강남',
    commercialArea: '강남대로',
    storeType: '중대형상가',
  },

  // 1. 과거 입점 이력 분석
  pastHistory: [
    { business: '일식 레스토랑', opened: '2020.03', closed: '2022.08', duration: '29개월', category: '음식점업' },
    { business: '카페', opened: '2018.11', closed: '2020.02', duration: '15개월', category: '음식점업' },
    { business: '의류 매장', opened: '2016.05', closed: '2018.09', duration: '28개월', category: '소매업' },
  ],

  // 2. 과거·현재 상권 지표 분석
  marketIndicators: {
    footTraffic: {
      weekday: '2,500명/시간',
      weekend: '300명/시간',
      peak: '평일 12-14시',
    },
    storesByType: {
      food: 245,
      cafe: 128,
      retail: 89,
      service: 156,
    },
    estimatedSales: '월 평균 4,200만원 (상권 단위)',
    rent: {
      monthly: '350만원',
      deposit: '5,000만원',
    },
    propertyPrice: '3.2억원 (평균)',
  },

  // 3. 공실 분석
  vacancyAnalysis: {
    currentRate: '24.1%',
    recentClosures: '최근 6개월 12건',
    rentToSalesRatio: '8.3%',
    longTermVacancyRisk: '높음',
    avgVacancyPeriod: '8개월',
  },

  // 4. AI 추천 결과
  recommendation: {
    district: '강남',
    commercialArea: '강남대로',
    storeType: '중대형상가',
    recommendedBusiness: '분식',
    predictedVacancyRate: '7.53%',
    suitabilityScore: 72,
    investmentGrade: 'B+',
  },
};

export function StoreDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const data = mockAnalysisData;

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-background pt-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">

        {/* Back button */}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/search')}
          className="mb-6 -ml-2"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          검색 결과로 돌아가기
        </Button>

        {/* Page header */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-3">
            <MapPin className="w-5 h-5 text-primary" />
            <span className="text-sm text-primary font-medium">공실 상가 상세 분석</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-2">테헤란로 상가</h1>
          <p className="text-muted-foreground mb-4">{data.location.address}</p>
          <div className="flex flex-wrap gap-2">
            <Badge className="bg-blue-100 text-blue-700 border-blue-200">상권: {data.location.commercialArea}</Badge>
            <Badge className="bg-purple-100 text-purple-700 border-purple-200">유형: {data.location.storeType}</Badge>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Left column - Main analysis */}
          <div className="lg:col-span-2 space-y-6">

            {/* 1. 과거 입점 이력 분석 */}
            <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-5">
                <Clock className="w-5 h-5 text-primary" />
                <h2 className="text-lg font-semibold text-foreground">과거 입점 이력 분석</h2>
              </div>
              <p className="text-xs text-muted-foreground mb-4">
                출처: 지방행정 인허가 데이터 API, 소상공인 상가업소정보 API, 국세청 사업자등록상태조회 API
              </p>
              <div className="space-y-3">
                {data.pastHistory.map((item, idx) => (
                  <div key={idx} className="bg-secondary/30 rounded-xl p-4 border border-border/30">
                    <div className="flex items-start justify-between mb-2">
                      <h4 className="font-semibold text-sm text-foreground">{item.business}</h4>
                      <Badge variant="outline" className="text-xs">{item.category}</Badge>
                    </div>
                    <div className="grid grid-cols-3 gap-3 text-xs text-muted-foreground">
                      <div>
                        <span className="block text-foreground font-medium">개업</span>
                        {item.opened}
                      </div>
                      <div>
                        <span className="block text-foreground font-medium">폐업</span>
                        {item.closed}
                      </div>
                      <div>
                        <span className="block text-foreground font-medium">영업기간</span>
                        {item.duration}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 2. 과거·현재 상권 지표 분석 */}
            <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-5">
                <TrendingUp className="w-5 h-5 text-emerald-500" />
                <h2 className="text-lg font-semibold text-foreground">상권 지표 분석</h2>
              </div>
              <p className="text-xs text-muted-foreground mb-4">
                상권/행정동 단위 추정 지표 (개별 점포 실제 매출 아님)
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                {/* 유동인구 */}
                <div className="bg-gradient-to-br from-blue-50 to-blue-100/50 dark:from-blue-900/20 dark:to-blue-800/10 rounded-xl p-4 border border-blue-200 dark:border-blue-800">
                  <div className="flex items-center gap-2 mb-3">
                    <Users className="w-4 h-4 text-blue-600" />
                    <h3 className="font-semibold text-sm text-foreground">유동인구</h3>
                  </div>
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">평일</span>
                      <span className="font-semibold text-foreground">{data.marketIndicators.footTraffic.weekday}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">주말</span>
                      <span className="font-semibold text-foreground">{data.marketIndicators.footTraffic.weekend}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">피크 시간</span>
                      <span className="font-semibold text-foreground">{data.marketIndicators.footTraffic.peak}</span>
                    </div>
                  </div>
                </div>

                {/* 업종별 점포 수 */}
                <div className="bg-gradient-to-br from-purple-50 to-purple-100/50 dark:from-purple-900/20 dark:to-purple-800/10 rounded-xl p-4 border border-purple-200 dark:border-purple-800">
                  <div className="flex items-center gap-2 mb-3">
                    <Store className="w-4 h-4 text-purple-600" />
                    <h3 className="font-semibold text-sm text-foreground">업종별 점포 수</h3>
                  </div>
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">음식점</span>
                      <span className="font-semibold text-foreground">{data.marketIndicators.storesByType.food}개</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">카페</span>
                      <span className="font-semibold text-foreground">{data.marketIndicators.storesByType.cafe}개</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">소매업</span>
                      <span className="font-semibold text-foreground">{data.marketIndicators.storesByType.retail}개</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3">
                <div className="flex items-center justify-between p-3 bg-secondary/30 rounded-xl border border-border/30">
                  <span className="text-sm text-muted-foreground">상권 추정 매출</span>
                  <span className="text-sm font-bold text-foreground">{data.marketIndicators.estimatedSales}</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-secondary/30 rounded-xl border border-border/30">
                  <span className="text-sm text-muted-foreground">월세 / 보증금</span>
                  <span className="text-sm font-bold text-foreground">{data.marketIndicators.rent.monthly} / {data.marketIndicators.rent.deposit}</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-secondary/30 rounded-xl border border-border/30">
                  <span className="text-sm text-muted-foreground">평균 매매가</span>
                  <span className="text-sm font-bold text-foreground">{data.marketIndicators.propertyPrice}</span>
                </div>
              </div>
            </div>

            {/* 3. 공실 분석 */}
            <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-5">
                <AlertCircle className="w-5 h-5 text-orange-500" />
                <h2 className="text-lg font-semibold text-foreground">공실 위험도 분석</h2>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-4">
                <div className="text-center p-4 bg-red-50 dark:bg-red-900/20 rounded-xl border border-red-200 dark:border-red-800">
                  <div className="text-2xl font-bold text-red-600 mb-1">{data.vacancyAnalysis.currentRate}</div>
                  <div className="text-xs text-muted-foreground">현재 공실률</div>
                </div>
                <div className="text-center p-4 bg-orange-50 dark:bg-orange-900/20 rounded-xl border border-orange-200 dark:border-orange-800">
                  <div className="text-2xl font-bold text-orange-600 mb-1">{data.vacancyAnalysis.recentClosures.split(' ')[2]}</div>
                  <div className="text-xs text-muted-foreground">최근 6개월 폐업</div>
                </div>
                <div className="text-center p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-xl border border-yellow-200 dark:border-yellow-800">
                  <div className="text-2xl font-bold text-yellow-700 mb-1">{data.vacancyAnalysis.rentToSalesRatio}</div>
                  <div className="text-xs text-muted-foreground">임대료/매출 비율</div>
                </div>
              </div>

              <div className="flex items-center justify-between p-4 bg-gradient-to-r from-orange-50 to-red-50 dark:from-orange-900/20 dark:to-red-900/20 rounded-xl border border-orange-200 dark:border-orange-800">
                <div>
                  <div className="text-sm font-semibold text-foreground mb-1">장기 공실 위험도</div>
                  <div className="text-xs text-muted-foreground">평균 공실 기간: {data.vacancyAnalysis.avgVacancyPeriod}</div>
                </div>
                <Badge className="bg-orange-500 text-white border-0">{data.vacancyAnalysis.longTermVacancyRisk}</Badge>
              </div>
            </div>

          </div>

          {/* Right column - Recommendation */}
          <div className="lg:col-span-1">
            <div className="bg-gradient-to-br from-primary/10 to-emerald-500/10 border border-primary/30 rounded-2xl p-6 shadow-sm sticky top-24">
              <div className="flex items-center gap-2 mb-5">
                <BarChart3 className="w-5 h-5 text-primary" />
                <h2 className="text-lg font-semibold text-foreground">AI 추천 결과</h2>
              </div>

              <div className="space-y-4 mb-6">
                <div>
                  <div className="text-xs text-muted-foreground mb-1">상권</div>
                  <div className="text-base font-semibold text-foreground">{data.recommendation.district}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground mb-1">상권 종류</div>
                  <div className="text-base font-semibold text-foreground">{data.recommendation.commercialArea}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground mb-1">상가 유형</div>
                  <div className="text-base font-semibold text-foreground">{data.recommendation.storeType}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground mb-1">추천 업종</div>
                  <div className="text-base font-semibold text-primary">{data.recommendation.recommendedBusiness}</div>
                </div>
              </div>

              <div className="border-t border-border/30 pt-4 space-y-3">
                <div className="bg-card rounded-xl p-4 border border-border/30">
                  <div className="text-xs text-muted-foreground mb-2">3개월 뒤 예상 공실률</div>
                  <div className="text-2xl font-bold text-emerald-600">{data.recommendation.predictedVacancyRate}</div>
                </div>
                <div className="bg-card rounded-xl p-4 border border-border/30">
                  <div className="text-xs text-muted-foreground mb-2">입점 적합도 점수</div>
                  <div className="flex items-center gap-2">
                    <div className="text-2xl font-bold text-foreground">{data.recommendation.suitabilityScore}</div>
                    <div className="text-sm text-muted-foreground">/ 100</div>
                  </div>
                </div>
                <div className="bg-card rounded-xl p-4 border border-border/30">
                  <div className="text-xs text-muted-foreground mb-2">투자 등급</div>
                  <Badge className="bg-blue-500 text-white border-0 text-base px-3 py-1">{data.recommendation.investmentGrade}</Badge>
                </div>
              </div>

              <div className="mt-6 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-xl">
                <p className="text-xs text-yellow-800 dark:text-yellow-400 leading-relaxed">
                  <strong>분석 기준:</strong> 유동인구, 업종별 입점 수, 상권 추정 매출, 월세/매매가, 과거 폐업률, 평균 영업기간을 종합한 AI 분석 결과입니다.
                </p>
              </div>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
