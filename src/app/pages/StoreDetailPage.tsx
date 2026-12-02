import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router';
import { ArrowLeft, AlertCircle, BarChart3, Clock, MapPin, Store, TrendingUp } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { getMarketDetail, MarketDetail } from '../lib/api';

function riskClass(risk: string) {
  if (risk === '높음') return 'bg-red-100 text-red-700 border-red-200';
  if (risk === '보통') return 'bg-yellow-100 text-yellow-700 border-yellow-200';
  return 'bg-emerald-100 text-emerald-700 border-emerald-200';
}

export function StoreDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<MarketDetail | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    getMarketDetail(id)
      .then(setData)
      .catch((err) => setError(err.message));
  }, [id]);

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-background pt-20">
        <div className="max-w-4xl mx-auto px-4 py-10">
          <Button variant="ghost" size="sm" onClick={() => navigate('/search')} className="mb-6 -ml-2">
            <ArrowLeft className="w-4 h-4 mr-2" />검색 결과로 돌아가기
          </Button>
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700 flex gap-3">
            <AlertCircle className="w-5 h-5" />
            상세 데이터를 불러오지 못했습니다: {error}
          </div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-background pt-20">
        <div className="max-w-4xl mx-auto px-4 py-20 text-center text-muted-foreground">모델 데이터를 불러오는 중입니다.</div>
      </div>
    );
  }

  const trend = data.history.map((item) => ({
    date: item.date.slice(2, 7),
    공실률: item.vacancy_rate,
    임대료: item.monthly_rent_per_sqm,
  }));

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-background pt-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <Button variant="ghost" size="sm" onClick={() => navigate('/search')} className="mb-6 -ml-2">
          <ArrowLeft className="w-4 h-4 mr-2" />
          검색 결과로 돌아가기
        </Button>

        <div className="mb-8">
          <div className="flex items-center gap-2 mb-3">
            <MapPin className="w-5 h-5 text-primary" />
            <span className="text-sm text-primary font-medium">서울 상권 상세 예측</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-2">{data.market_name} {data.building_type_label}</h1>
          <p className="text-muted-foreground mb-4">
            {data.market_group} 권역 · {data.business_type} · 기준일 {data.latest_date}
          </p>
          <div className="flex flex-wrap gap-2">
            <Badge className={riskClass(data.risk)}>위험도 {data.risk}</Badge>
            <Badge variant="outline">데이터 범위: 서울</Badge>
            <Badge variant="outline">좌표: {data.coordinate_source === 'vworld_search' ? 'VWorld 검색' : 'CSV 좌표 없음, 추정 배치'}</Badge>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-card border border-border/50 rounded-2xl p-5">
                <Clock className="w-5 h-5 text-primary mb-3" />
                <div className="text-xs text-muted-foreground mb-1">현재 공실률</div>
                <div className="text-3xl font-bold text-foreground">{data.current_vacancy_rate}%</div>
              </div>
              <div className="bg-card border border-border/50 rounded-2xl p-5">
                <TrendingUp className="w-5 h-5 text-primary mb-3" />
                <div className="text-xs text-muted-foreground mb-1">3개월 후 모델 예측</div>
                <div className="text-3xl font-bold text-primary">{data.predicted_vacancy_rate_3m}%</div>
              </div>
              <div className="bg-card border border-border/50 rounded-2xl p-5">
                <BarChart3 className="w-5 h-5 text-primary mb-3" />
                <div className="text-xs text-muted-foreground mb-1">예상 변화</div>
                <div className="text-3xl font-bold text-orange-600">{data.change_3m > 0 ? '+' : ''}{data.change_3m}%p</div>
              </div>
            </div>

            <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm">
              <h2 className="text-sm font-semibold text-foreground mb-5">최근 12개월 공실률 추이</h2>
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={trend}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} unit="%" />
                  <Tooltip formatter={(value: number) => `${value}%`} />
                  <Line type="monotone" dataKey="공실률" stroke="#ef4444" strokeWidth={3} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm">
              <h2 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
                <Store className="w-4 h-4 text-primary" />
                상권 지표
              </h2>
              <div className="space-y-4 text-sm">
                <div className="flex justify-between gap-4">
                  <span className="text-muted-foreground">업종 사업체 수</span>
                  <span className="font-semibold text-foreground">{data.store_count.toLocaleString()}개</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-muted-foreground">1년 이상 생존율</span>
                  <span className="font-semibold text-foreground">{data.survival_rate_over_1_year != null ? `${(data.survival_rate_over_1_year * 100).toFixed(1)}%` : '자료 없음'}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-muted-foreground">직전 폐업 빈도</span>
                  <span className="font-semibold text-foreground">{(data.closure_frequency * 100).toFixed(1)}%</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-muted-foreground">임대료</span>
                  <span className="font-semibold text-foreground">{data.monthly_rent_per_sqm.toLocaleString()}천원/m2</span>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
