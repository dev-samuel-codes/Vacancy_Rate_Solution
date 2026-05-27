import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router';
import { Search, MapPin, Clock } from 'lucide-react';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';

const allStores = [
  // 서울
  { id: 1, name: '테헤란로 상가', region: '서울', district: '강남구', address: '서울 강남구 테헤란로 152', area: 85, floor: '2층', deposit: 5000, monthly: 350, type: '음식점', vacantMonths: 8 },
  { id: 2, name: '홍대 상권 점포', region: '서울', district: '마포구', address: '서울 마포구 와우산로 94', area: 45, floor: '1층', deposit: 3000, monthly: 200, type: '카페', vacantMonths: 3 },
  { id: 3, name: '신촌역 인근 상가', region: '서울', district: '서대문구', address: '서울 서대문구 신촌로 83', area: 120, floor: '1층', deposit: 8000, monthly: 500, type: '소매업', vacantMonths: 14 },
  { id: 4, name: '종로 상권 점포', region: '서울', district: '종로구', address: '서울 종로구 종로 99', area: 60, floor: '3층', deposit: 2000, monthly: 150, type: '서비스업', vacantMonths: 6 },
  { id: 5, name: '영등포 타임스퀘어 인근', region: '서울', district: '영등포구', address: '서울 영등포구 영중로 15', area: 200, floor: '지하1층', deposit: 10000, monthly: 800, type: '소매업', vacantMonths: 20 },
  { id: 6, name: '강남 가로수길 점포', region: '서울', district: '강남구', address: '서울 강남구 도산대로13길 8', area: 38, floor: '1층', deposit: 6000, monthly: 450, type: '카페', vacantMonths: 2 },
  { id: 7, name: '이태원 상권 상가', region: '서울', district: '용산구', address: '서울 용산구 이태원로 177', area: 72, floor: '1층', deposit: 4000, monthly: 280, type: '음식점', vacantMonths: 11 },
  { id: 8, name: '잠실 상권 점포', region: '서울', district: '송파구', address: '서울 송파구 올림픽로 300', area: 95, floor: '2층', deposit: 5500, monthly: 380, type: '서비스업', vacantMonths: 7 },
  { id: 9, name: '서초 교대역 상가', region: '서울', district: '서초구', address: '서울 서초구 서초대로 219', area: 55, floor: '1층', deposit: 7000, monthly: 420, type: '음식점', vacantMonths: 5 },
  { id: 10, name: '광화문 상권 사무실', region: '서울', district: '종로구', address: '서울 종로구 세종대로 149', area: 145, floor: '4층', deposit: 3000, monthly: 250, type: '사무실', vacantMonths: 9 },

  // 부산
  { id: 11, name: '해운대 해변 상가', region: '부산', district: '해운대구', address: '부산 해운대구 해운대해변로 264', area: 90, floor: '1층', deposit: 4500, monthly: 320, type: '음식점', vacantMonths: 5 },
  { id: 12, name: '광복동 패션 매장', region: '부산', district: '중구', address: '부산 중구 광복로 55', area: 65, floor: '2층', deposit: 3500, monthly: 250, type: '소매업', vacantMonths: 12 },
  { id: 13, name: '서면 카페', region: '부산', district: '부산진구', address: '부산 부산진구 서면로 68', area: 50, floor: '1층', deposit: 3000, monthly: 210, type: '카페', vacantMonths: 4 },

  // 대구
  { id: 14, name: '동성로 상권', region: '대구', district: '중구', address: '대구 중구 동성로2가 88', area: 70, floor: '1층', deposit: 3200, monthly: 230, type: '카페', vacantMonths: 7 },
  { id: 15, name: '수성못 인근 점포', region: '대구', district: '수성구', address: '대구 수성구 두산동 123', area: 80, floor: '1층', deposit: 3800, monthly: 270, type: '음식점', vacantMonths: 9 },

  // 인천
  { id: 16, name: '구월동 상가', region: '인천', district: '남동구', address: '인천 남동구 구월동 1455', area: 75, floor: '2층', deposit: 3300, monthly: 240, type: '서비스업', vacantMonths: 6 },
  { id: 17, name: '송도 신도시 점포', region: '인천', district: '연수구', address: '인천 연수구 송도동 24', area: 85, floor: '1층', deposit: 4000, monthly: 290, type: '카페', vacantMonths: 3 },

  // 경기
  { id: 18, name: '수원 영통 상가', region: '경기', district: '수원시 영통구', address: '경기 수원시 영통구 영통로 156', area: 70, floor: '1층', deposit: 3500, monthly: 260, type: '음식점', vacantMonths: 8 },
  { id: 19, name: '분당 정자동 점포', region: '경기', district: '성남시 분당구', address: '경기 성남시 분당구 정자동 178', area: 60, floor: '2층', deposit: 4200, monthly: 300, type: '카페', vacantMonths: 5 },
  { id: 20, name: '일산 상권', region: '경기', district: '고양시 일산서구', address: '경기 고양시 일산서구 주엽동 85', area: 95, floor: '1층', deposit: 3800, monthly: 280, type: '소매업', vacantMonths: 11 },

  // 전북
  { id: 21, name: '전주 한옥마을 인근', region: '전북', district: '전주시 완산구', address: '전북 전주시 완산구 태조로 55', area: 65, floor: '1층', deposit: 2900, monthly: 210, type: '카페', vacantMonths: 6 },
  { id: 22, name: '전주 덕진구 상가', region: '전북', district: '전주시 덕진구', address: '전북 전주시 덕진구 백제대로 88', area: 75, floor: '2층', deposit: 3100, monthly: 230, type: '음식점', vacantMonths: 9 },

  // 충남
  { id: 23, name: '천안 신부동 점포', region: '충남', district: '천안시 동남구', address: '충남 천안시 동남구 신부동 123', area: 68, floor: '1층', deposit: 3000, monthly: 220, type: '카페', vacantMonths: 7 },
  { id: 24, name: '천안 불당동 상가', region: '충남', district: '천안시 서북구', address: '충남 천안시 서북구 불당동 456', area: 72, floor: '1층', deposit: 3200, monthly: 240, type: '소매업', vacantMonths: 10 },

  // 제주
  { id: 25, name: '제주 신시가지 점포', region: '제주', district: '제주시', address: '제주 제주시 연동 312', area: 55, floor: '1층', deposit: 2800, monthly: 220, type: '카페', vacantMonths: 15 },
  { id: 26, name: '서귀포 중문 상가', region: '제주', district: '서귀포시', address: '제주 서귀포시 중문동 2563', area: 70, floor: '1층', deposit: 3000, monthly: 240, type: '음식점', vacantMonths: 13 },
];

const regionData: Record<string, string[]> = {
  '전체': [],
  '서울': ['전체', '강남구', '강동구', '강북구', '강서구', '관악구', '광진구', '구로구', '금천구', '노원구', '도봉구', '동대문구', '동작구', '마포구', '서대문구', '서초구', '성동구', '성북구', '송파구', '양천구', '영등포구', '용산구', '은평구', '종로구', '중구', '중랑구'],
  '부산': ['전체', '해운대구', '수영구', '남구', '부산진구', '동래구', '사하구', '연제구', '중구'],
  '대구': ['전체', '수성구', '중구', '동구', '달서구', '북구'],
  '인천': ['전체', '남동구', '연수구', '부평구', '계양구', '서구'],
  '광주': ['전체', '서구', '북구', '동구', '남구'],
  '대전': ['전체', '서구', '유성구', '중구', '동구'],
  '울산': ['전체', '남구', '중구', '동구', '북구'],
  '세종': ['전체', '세종시'],
  '경기': ['전체', '수원시 장안구', '수원시 권선구', '수원시 팔달구', '수원시 영통구', '성남시 수정구', '성남시 중원구', '성남시 분당구', '고양시 덕양구', '고양시 일산동구', '고양시 일산서구', '용인시 처인구', '용인시 기흥구', '용인시 수지구', '부천시', '안산시 상록구', '안산시 단원구', '안양시 만안구', '안양시 동안구'],
  '강원': ['전체', '춘천시', '원주시', '강릉시', '동해시', '속초시'],
  '충북': ['전체', '청주시 상당구', '청주시 서원구', '청주시 흥덕구', '청주시 청원구', '충주시'],
  '충남': ['전체', '천안시 동남구', '천안시 서북구', '아산시', '공주시'],
  '전북': ['전체', '전주시 완산구', '전주시 덕진구', '익산시', '군산시'],
  '전남': ['전체', '여수시', '순천시', '목포시'],
  '경북': ['전체', '포항시 남구', '포항시 북구', '경주시', '구미시'],
  '경남': ['전체', '창원시 의창구', '창원시 성산구', '창원시 마산합포구', '창원시 마산회원구', '창원시 진해구', '김해시', '양산시'],
  '제주': ['전체', '제주시', '서귀포시'],
};

const regionKeys = Object.keys(regionData);
const typeFilters = ['전체', '음식점', '카페', '소매업', '서비스업', '사무실'];

function vacancyColor(months: number) {
  if (months >= 12) return 'text-red-500';
  if (months >= 6) return 'text-orange-500';
  return 'text-emerald-500';
}

export function SearchPage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [selectedRegion, setSelectedRegion] = useState('전체');
  const [selectedDistrict, setSelectedDistrict] = useState('전체');
  const [activeType, setActiveType] = useState('전체');

  const currentDistricts = useMemo(
    () => regionData[selectedRegion] || ['전체'],
    [selectedRegion]
  );

  // 지역 변경 시 구/시를 '전체'로 초기화
  useMemo(() => {
    if (selectedRegion === '전체' || !currentDistricts.includes(selectedDistrict)) {
      setSelectedDistrict('전체');
    }
  }, [selectedRegion, currentDistricts, selectedDistrict]);

  const filtered = useMemo(() => {
    return allStores.filter((s) => {
      const q = query.toLowerCase();
      const matchQuery = !q || s.address.toLowerCase().includes(q) || s.name.toLowerCase().includes(q) || s.type.includes(q);
      const matchType = activeType === '전체' || s.type === activeType;
      const matchRegion = selectedRegion === '전체' || s.region === selectedRegion;
      const matchDistrict = selectedDistrict === '전체' || s.district === selectedDistrict;
      return matchQuery && matchType && matchRegion && matchDistrict;
    });
  }, [query, activeType, selectedRegion, selectedDistrict]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-background pt-20">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">

        {/* Page header */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-3">
            <Search className="w-5 h-5 text-primary" />
            <span className="text-sm text-primary font-medium">공실 상가 데이터베이스</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-3">공실 상가 검색</h1>
          <p className="text-muted-foreground">지역, 업종, 상가명으로 공실 상가를 검색하세요</p>
        </div>

        {/* Search input */}
        <div className="relative mb-4">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
          <Input
            placeholder="주소, 상가명, 업종으로 검색..."
            className="pl-11 h-12 rounded-2xl bg-card border-border/50 text-base"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        {/* Region filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
          <div>
            <label className="text-xs text-muted-foreground mb-1.5 block">광역시/도</label>
            <select
              value={selectedRegion}
              onChange={(e) => setSelectedRegion(e.target.value)}
              className="w-full h-10 rounded-xl border border-border/50 bg-card text-foreground text-sm px-3 focus:outline-none focus:ring-2 focus:ring-primary"
            >
              {regionKeys.map((region) => (
                <option key={region} value={region}>
                  {region}
                </option>
              ))}
            </select>
          </div>
          {selectedRegion !== '전체' && currentDistricts.length > 0 && (
            <div>
              <label className="text-xs text-muted-foreground mb-1.5 block">구/시</label>
              <select
                value={selectedDistrict}
                onChange={(e) => setSelectedDistrict(e.target.value)}
                className="w-full h-10 rounded-xl border border-border/50 bg-card text-foreground text-sm px-3 focus:outline-none focus:ring-2 focus:ring-primary"
              >
                {currentDistricts.map((district) => (
                  <option key={district} value={district}>
                    {district}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Type filters */}
        <div className="flex flex-wrap gap-2 mb-5">
          {typeFilters.map((type) => (
            <button
              key={type}
              onClick={() => setActiveType(type)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-200 border ${
                activeType === type
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-card text-foreground border-border/50 hover:border-primary/40'
              }`}
            >
              {type}
            </button>
          ))}
        </div>

        {/* Results */}
        <div className="space-y-4">
          {filtered.map((store) => (
            <div
              key={store.id}
              onClick={() => navigate(`/search/${store.id}`)}
              className="bg-card border border-border/50 rounded-2xl p-5 shadow-sm hover:shadow-md hover:border-primary/20 transition-all duration-300 cursor-pointer group"
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-base text-foreground group-hover:text-primary transition-colors">
                    {store.name}
                  </h3>
                  <div className="flex items-center gap-1 text-sm text-muted-foreground mt-1">
                    <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
                    {store.address}
                  </div>
                </div>
                <Badge className="bg-primary/10 text-primary border-primary/20 text-xs ml-3 flex-shrink-0">
                  {store.type}
                </Badge>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <div className="text-xs text-muted-foreground mb-0.5">면적 / 층</div>
                  <div className="text-sm font-semibold text-foreground">{store.area}㎡ / {store.floor}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground mb-0.5">보증금</div>
                  <div className="text-sm font-semibold text-foreground">{store.deposit.toLocaleString()}만원</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground mb-0.5">월세</div>
                  <div className="text-sm font-semibold text-foreground">{store.monthly}만원</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground mb-0.5 flex items-center gap-1">
                    <Clock className="w-3 h-3" />공실 기간
                  </div>
                  <div className={`text-sm font-semibold ${vacancyColor(store.vacantMonths)}`}>
                    {store.vacantMonths}개월
                  </div>
                </div>
              </div>
            </div>
          ))}

          {filtered.length === 0 && (
            <div className="text-center py-20 text-muted-foreground">
              <Search className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p>검색 결과가 없습니다</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
