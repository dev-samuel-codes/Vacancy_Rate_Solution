import { useState, useMemo } from 'react';
import { TrendingUp, AlertTriangle, Calendar, BarChart3 } from 'lucide-react';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar
} from 'recharts';

const regionData: Record<string, Array<{ name: string; current: number; month3: number; month6: number; month12: number; risk: string }>> = {
  '서울': [
    { name: '강남구', current: 24.1, month3: 26.3, month6: 28.1, month12: 31.2, risk: '높음' },
    { name: '강동구', current: 10.9, month3: 11.2, month6: 11.8, month12: 12.9, risk: '보통' },
    { name: '강북구', current: 7.2, month3: 7.0, month6: 6.9, month12: 6.5, risk: '낮음' },
    { name: '강서구', current: 8.9, month3: 9.1, month6: 9.5, month12: 10.2, risk: '보통' },
    { name: '관악구', current: 8.6, month3: 8.4, month6: 8.3, month12: 7.9, risk: '낮음' },
    { name: '광진구', current: 9.8, month3: 10.1, month6: 10.6, month12: 11.4, risk: '보통' },
    { name: '구로구', current: 10.2, month3: 10.5, month6: 11.0, month12: 12.1, risk: '보통' },
    { name: '금천구', current: 11.8, month3: 12.3, month6: 13.1, month12: 14.8, risk: '높음' },
    { name: '노원구', current: 5.4, month3: 5.2, month6: 5.0, month12: 4.6, risk: '낮음' },
    { name: '도봉구', current: 6.8, month3: 6.6, month6: 6.4, month12: 6.0, risk: '낮음' },
    { name: '동대문구', current: 16.2, month3: 17.1, month6: 18.3, month12: 20.5, risk: '높음' },
    { name: '동작구', current: 9.7, month3: 9.5, month6: 9.4, month12: 9.0, risk: '보통' },
    { name: '마포구', current: 19.6, month3: 21.2, month6: 23.1, month12: 26.8, risk: '높음' },
    { name: '서대문구', current: 14.8, month3: 15.6, month6: 16.8, month12: 19.2, risk: '높음' },
    { name: '서초구', current: 17.3, month3: 18.5, month6: 20.1, month12: 23.4, risk: '높음' },
    { name: '성동구', current: 12.4, month3: 13.0, month6: 13.9, month12: 15.6, risk: '보통' },
    { name: '성북구', current: 11.5, month3: 11.9, month6: 12.6, month12: 14.0, risk: '보통' },
    { name: '송파구', current: 13.8, month3: 14.5, month6: 15.6, month12: 17.8, risk: '높음' },
    { name: '양천구', current: 7.3, month3: 7.1, month6: 7.0, month12: 6.6, risk: '낮음' },
    { name: '영등포구', current: 20.4, month3: 22.1, month6: 24.3, month12: 28.1, risk: '높음' },
    { name: '용산구', current: 15.7, month3: 16.8, month6: 18.3, month12: 21.2, risk: '높음' },
    { name: '은평구', current: 9.1, month3: 9.0, month6: 8.9, month12: 8.5, risk: '낮음' },
    { name: '종로구', current: 18.5, month3: 19.9, month6: 21.7, month12: 25.3, risk: '높음' },
    { name: '중구', current: 22.3, month3: 24.1, month6: 26.5, month12: 30.8, risk: '높음' },
    { name: '중랑구', current: 8.3, month3: 8.2, month6: 8.1, month12: 7.7, risk: '낮음' },
  ],
  '부산': [
    { name: '해운대구', current: 13.2, month3: 13.8, month6: 14.6, month12: 16.2, risk: '보통' },
    { name: '수영구', current: 11.5, month3: 11.9, month6: 12.5, month12: 13.8, risk: '보통' },
    { name: '남구', current: 10.8, month3: 11.1, month6: 11.6, month12: 12.7, risk: '보통' },
    { name: '부산진구', current: 12.4, month3: 13.0, month6: 13.9, month12: 15.6, risk: '보통' },
    { name: '동래구', current: 9.8, month3: 10.0, month6: 10.4, month12: 11.2, risk: '낮음' },
    { name: '사하구', current: 11.2, month3: 11.6, month6: 12.2, month12: 13.5, risk: '보통' },
    { name: '연제구', current: 10.5, month3: 10.8, month6: 11.3, month12: 12.3, risk: '보통' },
    { name: '중구', current: 13.5, month3: 14.2, month6: 15.1, month12: 17.2, risk: '높음' },
  ],
  '대구': [
    { name: '수성구', current: 11.3, month3: 11.8, month6: 12.5, month12: 14.1, risk: '보통' },
    { name: '중구', current: 14.2, month3: 15.1, month6: 16.3, month12: 18.8, risk: '높음' },
    { name: '동구', current: 9.7, month3: 9.9, month6: 10.3, month12: 11.1, risk: '낮음' },
    { name: '달서구', current: 10.5, month3: 10.9, month6: 11.5, month12: 12.8, risk: '보통' },
    { name: '북구', current: 9.9, month3: 10.2, month6: 10.7, month12: 11.7, risk: '보통' },
  ],
  '인천': [
    { name: '남동구', current: 12.8, month3: 13.4, month6: 14.3, month12: 16.1, risk: '보통' },
    { name: '연수구', current: 11.4, month3: 11.8, month6: 12.4, month12: 13.7, risk: '보통' },
    { name: '부평구', current: 13.1, month3: 13.7, month6: 14.6, month12: 16.5, risk: '높음' },
    { name: '계양구', current: 10.2, month3: 10.5, month6: 11.0, month12: 12.1, risk: '보통' },
    { name: '서구', current: 11.8, month3: 12.3, month6: 13.0, month12: 14.5, risk: '보통' },
  ],
  '광주': [
    { name: '서구', current: 10.5, month3: 10.8, month6: 11.3, month12: 12.4, risk: '보통' },
    { name: '북구', current: 9.8, month3: 10.0, month6: 10.4, month12: 11.2, risk: '낮음' },
    { name: '동구', current: 11.2, month3: 11.6, month6: 12.2, month12: 13.5, risk: '보통' },
    { name: '남구', current: 10.1, month3: 10.4, month6: 10.9, month12: 11.9, risk: '보통' },
  ],
  '대전': [
    { name: '서구', current: 10.8, month3: 11.2, month6: 11.8, month12: 13.0, risk: '보통' },
    { name: '유성구', current: 9.5, month3: 9.7, month6: 10.1, month12: 10.8, risk: '낮음' },
    { name: '중구', current: 11.4, month3: 11.9, month6: 12.6, month12: 14.0, risk: '보통' },
    { name: '동구', current: 10.2, month3: 10.5, month6: 11.0, month12: 12.0, risk: '보통' },
  ],
  '울산': [
    { name: '남구', current: 9.2, month3: 9.4, month6: 9.8, month12: 10.5, risk: '낮음' },
    { name: '중구', current: 8.7, month3: 8.9, month6: 9.2, month12: 9.8, risk: '낮음' },
    { name: '동구', current: 10.1, month3: 10.4, month6: 10.9, month12: 11.8, risk: '보통' },
    { name: '북구', current: 8.5, month3: 8.7, month6: 9.0, month12: 9.6, risk: '낮음' },
  ],
  '세종': [
    { name: '세종시', current: 6.2, month3: 6.0, month6: 5.8, month12: 5.3, risk: '낮음' },
  ],
  '경기': [
    { name: '수원시 장안구', current: 13.2, month3: 13.9, month6: 14.9, month12: 17.0, risk: '높음' },
    { name: '수원시 권선구', current: 14.1, month3: 14.9, month6: 16.0, month12: 18.3, risk: '높음' },
    { name: '수원시 팔달구', current: 13.5, month3: 14.2, month6: 15.2, month12: 17.4, risk: '높음' },
    { name: '수원시 영통구', current: 14.3, month3: 15.1, month6: 16.3, month12: 18.7, risk: '높음' },
    { name: '성남시 수정구', current: 13.8, month3: 14.5, month6: 15.6, month12: 17.8, risk: '높음' },
    { name: '성남시 중원구', current: 14.5, month3: 15.3, month6: 16.5, month12: 19.0, risk: '높음' },
    { name: '성남시 분당구', current: 14.6, month3: 15.4, month6: 16.6, month12: 19.1, risk: '높음' },
    { name: '고양시 덕양구', current: 12.2, month3: 12.8, month6: 13.7, month12: 15.5, risk: '보통' },
    { name: '고양시 일산동구', current: 12.8, month3: 13.4, month6: 14.3, month12: 16.2, risk: '보통' },
    { name: '고양시 일산서구', current: 12.6, month3: 13.2, month6: 14.1, month12: 15.9, risk: '보통' },
    { name: '용인시 처인구', current: 11.5, month3: 12.0, month6: 12.7, month12: 14.2, risk: '보통' },
    { name: '용인시 기흥구', current: 12.1, month3: 12.6, month6: 13.4, month12: 15.0, risk: '보통' },
    { name: '용인시 수지구', current: 12.3, month3: 12.8, month6: 13.6, month12: 15.3, risk: '보통' },
    { name: '부천시', current: 13.4, month3: 14.1, month6: 15.1, month12: 17.2, risk: '높음' },
    { name: '안산시 상록구', current: 11.9, month3: 12.4, month6: 13.2, month12: 14.7, risk: '보통' },
    { name: '안산시 단원구', current: 12.3, month3: 12.8, month6: 13.6, month12: 15.2, risk: '보통' },
    { name: '안양시 만안구', current: 12.8, month3: 13.4, month6: 14.3, month12: 16.0, risk: '보통' },
    { name: '안양시 동안구', current: 13.1, month3: 13.7, month6: 14.6, month12: 16.5, risk: '높음' },
  ],
  '강원': [
    { name: '춘천시', current: 8.8, month3: 8.9, month6: 9.2, month12: 9.8, risk: '낮음' },
    { name: '원주시', current: 9.2, month3: 9.4, month6: 9.8, month12: 10.5, risk: '낮음' },
    { name: '강릉시', current: 7.9, month3: 7.8, month6: 7.7, month12: 7.3, risk: '낮음' },
    { name: '동해시', current: 7.5, month3: 7.4, month6: 7.3, month12: 6.9, risk: '낮음' },
    { name: '속초시', current: 8.2, month3: 8.1, month6: 8.0, month12: 7.6, risk: '낮음' },
  ],
  '충북': [
    { name: '청주시 상당구', current: 7.8, month3: 7.9, month6: 8.2, month12: 8.7, risk: '낮음' },
    { name: '청주시 서원구', current: 8.2, month3: 8.3, month6: 8.6, month12: 9.2, risk: '낮음' },
    { name: '청주시 흥덕구', current: 8.5, month3: 8.6, month6: 8.9, month12: 9.5, risk: '낮음' },
    { name: '청주시 청원구', current: 7.6, month3: 7.7, month6: 8.0, month12: 8.5, risk: '낮음' },
    { name: '충주시', current: 7.5, month3: 7.4, month6: 7.3, month12: 6.9, risk: '낮음' },
  ],
  '충남': [
    { name: '천안시 동남구', current: 8.4, month3: 8.6, month6: 8.9, month12: 9.6, risk: '낮음' },
    { name: '천안시 서북구', current: 8.8, month3: 9.0, month6: 9.4, month12: 10.1, risk: '낮음' },
    { name: '아산시', current: 7.8, month3: 7.9, month6: 8.2, month12: 8.7, risk: '낮음' },
    { name: '공주시', current: 7.2, month3: 7.1, month6: 7.0, month12: 6.6, risk: '낮음' },
  ],
  '전북': [
    { name: '전주시 완산구', current: 9.5, month3: 9.8, month6: 10.3, month12: 11.1, risk: '보통' },
    { name: '전주시 덕진구', current: 10.1, month3: 10.4, month6: 10.9, month12: 11.8, risk: '보통' },
    { name: '익산시', current: 8.9, month3: 9.0, month6: 9.3, month12: 9.9, risk: '낮음' },
    { name: '군산시', current: 8.5, month3: 8.6, month6: 8.9, month12: 9.5, risk: '낮음' },
  ],
  '전남': [
    { name: '여수시', current: 7.3, month3: 7.2, month6: 7.1, month12: 6.7, risk: '낮음' },
    { name: '순천시', current: 6.8, month3: 6.7, month6: 6.5, month12: 6.1, risk: '낮음' },
    { name: '목포시', current: 7.6, month3: 7.5, month6: 7.4, month12: 7.0, risk: '낮음' },
  ],
  '경북': [
    { name: '포항시 남구', current: 9.0, month3: 9.2, month6: 9.6, month12: 10.3, risk: '낮음' },
    { name: '포항시 북구', current: 9.2, month3: 9.4, month6: 9.8, month12: 10.5, risk: '낮음' },
    { name: '경주시', current: 8.4, month3: 8.5, month6: 8.8, month12: 9.4, risk: '낮음' },
    { name: '구미시', current: 8.8, month3: 9.0, month6: 9.4, month12: 10.1, risk: '낮음' },
  ],
  '경남': [
    { name: '창원시 의창구', current: 10.5, month3: 10.9, month6: 11.5, month12: 12.7, risk: '보통' },
    { name: '창원시 성산구', current: 10.8, month3: 11.2, month6: 11.8, month12: 13.0, risk: '보통' },
    { name: '창원시 마산합포구', current: 11.2, month3: 11.6, month6: 12.3, month12: 13.6, risk: '보통' },
    { name: '창원시 마산회원구', current: 10.6, month3: 11.0, month6: 11.6, month12: 12.8, risk: '보통' },
    { name: '창원시 진해구', current: 10.1, month3: 10.4, month6: 10.9, month12: 11.9, risk: '보통' },
    { name: '김해시', current: 9.9, month3: 10.2, month6: 10.7, month12: 11.6, risk: '보통' },
    { name: '양산시', current: 9.5, month3: 9.8, month6: 10.2, month12: 11.0, risk: '보통' },
  ],
  '제주': [
    { name: '제주시', current: 16.2, month3: 17.5, month6: 19.2, month12: 22.4, risk: '높음' },
    { name: '서귀포시', current: 15.1, month3: 16.2, month6: 17.7, month12: 20.6, risk: '높음' },
  ],
};

const regions = Object.keys(regionData);
const allDistricts = Object.values(regionData).flat();

const industryPredictions = [
  {
    industry: '음식점',
    current: 18.5,
    month3: 19.8,
    month6: 21.4,
    month12: 24.2,
    factors: {
      footTraffic: 65,
      competition: 85,
      profitability: 45,
      marketSaturation: 80,
      economicSensitivity: 70
    }
  },
  {
    industry: '카페',
    current: 22.1,
    month3: 24.3,
    month6: 27.1,
    month12: 32.5,
    factors: {
      footTraffic: 70,
      competition: 95,
      profitability: 40,
      marketSaturation: 90,
      economicSensitivity: 75
    }
  },
  {
    industry: '소매업',
    current: 15.2,
    month3: 16.1,
    month6: 17.3,
    month12: 19.8,
    factors: {
      footTraffic: 60,
      competition: 70,
      profitability: 50,
      marketSaturation: 65,
      economicSensitivity: 80
    }
  },
  {
    industry: '서비스업',
    current: 12.8,
    month3: 13.2,
    month6: 13.9,
    month12: 15.4,
    factors: {
      footTraffic: 55,
      competition: 60,
      profitability: 60,
      marketSaturation: 50,
      economicSensitivity: 65
    }
  },
];

function getRiskColor(risk: string) {
  if (risk === '높음') return 'text-red-500 bg-red-100 dark:bg-red-900/30 border-red-200 dark:border-red-800';
  if (risk === '보통') return 'text-yellow-600 bg-yellow-100 dark:bg-yellow-900/30 border-yellow-200 dark:border-yellow-800';
  return 'text-emerald-600 bg-emerald-100 dark:bg-emerald-900/30 border-emerald-200 dark:border-emerald-800';
}

export function PredictionPage() {
  const [selectedRegion, setSelectedRegion] = useState('서울');
  const [selectedDistrictName, setSelectedDistrictName] = useState('강남구');
  const [selectedIndustry, setSelectedIndustry] = useState(industryPredictions[0]);

  const currentDistricts = useMemo(
    () => regionData[selectedRegion] || [],
    [selectedRegion]
  );

  const selectedDistrict = useMemo(
    () => currentDistricts.find(d => d.name === selectedDistrictName) || currentDistricts[0],
    [currentDistricts, selectedDistrictName]
  );

  // 지역 변경 시 첫 번째 구로 자동 선택
  useMemo(() => {
    if (currentDistricts.length > 0 && !currentDistricts.find(d => d.name === selectedDistrictName)) {
      setSelectedDistrictName(currentDistricts[0].name);
    }
  }, [selectedRegion, currentDistricts, selectedDistrictName]);

  const districtTrend = [
    { period: '현재', value: selectedDistrict.current, id: 'current' },
    { period: '3개월', value: selectedDistrict.month3, id: 'month3' },
    { period: '6개월', value: selectedDistrict.month6, id: 'month6' },
    { period: '12개월', value: selectedDistrict.month12, id: 'month12' },
  ];

  const industryComparison = industryPredictions.map((ind, idx) => ({
    name: ind.industry,
    현재: ind.current,
    '12개월후': ind.month12,
    id: `industry-${idx}`
  }));

  const radarData = [
    { factor: '유동인구', value: selectedIndustry.factors.footTraffic, fullMark: 100, id: 'footTraffic' },
    { factor: '경쟁강도', value: selectedIndustry.factors.competition, fullMark: 100, id: 'competition' },
    { factor: '수익성', value: selectedIndustry.factors.profitability, fullMark: 100, id: 'profitability' },
    { factor: '시장포화도', value: selectedIndustry.factors.marketSaturation, fullMark: 100, id: 'marketSaturation' },
    { factor: '경기민감도', value: selectedIndustry.factors.economicSensitivity, fullMark: 100, id: 'economicSensitivity' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-background pt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">

        {/* Page header */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="w-5 h-5 text-primary" />
            <span className="text-sm text-primary font-medium">AI 기반 미래 분석</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-3">추후 공실 상가 예측</h1>
          <p className="text-muted-foreground">과거 데이터와 시장 동향을 분석하여 향후 공실률 변화를 예측합니다</p>
        </div>

        {/* Alert Box */}
        <div className="mb-8 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-2xl p-5">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-orange-900 dark:text-orange-400 mb-1">공실률 증가 추세 감지</h3>
              <p className="text-sm text-orange-800 dark:text-orange-400">
                전국 평균 공실률이 향후 12개월 내 <strong>11.2% → 12.9%</strong>로 증가할 것으로 예측됩니다.
                특히 서울 강남구, 제주 제주시, 경기 성남시 등 고위험 지역에 대한 선제적 정책 개입이 필요합니다.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">

          {/* District Selection */}
          <div className="lg:col-span-1">
            <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm sticky top-24">
              <h2 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-primary" />
                지역별 예측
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

              <div className="space-y-3">
                <div className="p-3 bg-secondary/30 rounded-xl">
                  <div className="text-xs text-muted-foreground mb-1">현재 공실률</div>
                  <div className="text-2xl font-bold text-foreground">{selectedDistrict.current}%</div>
                </div>
                <div className="p-3 bg-red-50 dark:bg-red-900/20 rounded-xl border border-red-200 dark:border-red-800">
                  <div className="text-xs text-muted-foreground mb-1">12개월 후 예측</div>
                  <div className="text-2xl font-bold text-red-600">{selectedDistrict.month12}%</div>
                </div>
                <div className="p-3 bg-orange-50 dark:bg-orange-900/20 rounded-xl border border-orange-200 dark:border-orange-800">
                  <div className="text-xs text-muted-foreground mb-1">예상 증가폭</div>
                  <div className="text-2xl font-bold text-orange-600">
                    +{(selectedDistrict.month12 - selectedDistrict.current).toFixed(1)}%p
                  </div>
                </div>
                <div className={`p-3 rounded-xl border ${getRiskColor(selectedDistrict.risk)}`}>
                  <div className="text-xs mb-1">위험도 평가</div>
                  <div className="text-lg font-bold">{selectedDistrict.risk}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Charts */}
          <div className="lg:col-span-2 space-y-6">

            {/* District Trend */}
            <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm">
              <h2 className="text-sm font-semibold text-foreground mb-5">
                {selectedDistrict.name} 공실률 변화 예측
              </h2>
              <ResponsiveContainer width="100%" height={240}>
                <LineChart data={districtTrend}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} unit="%" domain={[0, Math.ceil(selectedDistrict.month12) + 5]} />
                  <Tooltip formatter={(v: number) => `${v}%`} />
                  <Line
                    type="monotone"
                    dataKey="value"
                    stroke="#ef4444"
                    strokeWidth={3}
                    dot={{ r: 5, fill: '#ef4444' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Industry Comparison */}
            <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm">
              <h2 className="text-sm font-semibold text-foreground mb-5">업종별 공실률 예측 비교</h2>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={industryComparison}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} unit="%" domain={[0, 35]} />
                  <Tooltip formatter={(v: number) => `${v}%`} />
                  <Legend />
                  <Bar dataKey="현재" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="12개월후" fill="#ef4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

          </div>

        </div>

        {/* Industry Risk Analysis */}
        <div className="grid grid-cols-1 gap-6 mb-6">

          {/* Industry Selection & Radar */}
          <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm max-w-2xl mx-auto">
            <h2 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-primary" />
              업종별 위험 요인 분석
            </h2>

            <select
              value={selectedIndustry.industry}
              onChange={(e) => setSelectedIndustry(industryPredictions.find(i => i.industry === e.target.value) || industryPredictions[0])}
              className="w-full h-10 rounded-xl border border-border/50 bg-background text-foreground text-sm px-3 focus:outline-none focus:ring-2 focus:ring-primary mb-6"
            >
              {industryPredictions.map((ind) => (
                <option key={ind.industry} value={ind.industry}>{ind.industry}</option>
              ))}
            </select>

            <ResponsiveContainer width="100%" height={280}>
              <RadarChart data={radarData}>
                <PolarGrid />
                <PolarAngleAxis dataKey="factor" tick={{ fontSize: 11 }} />
                <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fontSize: 10 }} />
                <Radar
                  name={selectedIndustry.industry}
                  dataKey="value"
                  stroke="#ef4444"
                  fill="#ef4444"
                  fillOpacity={0.6}
                />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>

            <p className="text-xs text-muted-foreground mt-4 text-center">
              값이 높을수록 해당 요인이 공실률 증가에 큰 영향을 미칩니다
            </p>
          </div>

        </div>

      </div>
    </div>
  );
}
