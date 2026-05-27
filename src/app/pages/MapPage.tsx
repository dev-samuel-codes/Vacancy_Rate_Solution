import { useState, useMemo } from 'react';
import { MapPin, Navigation } from 'lucide-react';
import { useNavigate } from 'react-router';

const stores = [
  // 서울
  { id: 1, name: '테헤란로 상가', region: '서울', district: '강남구', address: '서울 강남구 테헤란로 152', lat: 37.5055, lng: 127.0505, type: '음식점', vacantMonths: 8 },
  { id: 2, name: '홍대 상권 점포', region: '서울', district: '마포구', address: '서울 마포구 와우산로 94', lat: 37.5565, lng: 126.9245, type: '카페', vacantMonths: 3 },
  { id: 3, name: '신촌역 인근 상가', region: '서울', district: '서대문구', address: '서울 서대문구 신촌로 83', lat: 37.5598, lng: 126.9367, type: '소매업', vacantMonths: 14 },
  { id: 4, name: '종로 상권 점포', region: '서울', district: '종로구', address: '서울 종로구 종로 99', lat: 37.5704, lng: 126.9828, type: '서비스업', vacantMonths: 6 },
  { id: 5, name: '영등포 타임스퀘어 인근', region: '서울', district: '영등포구', address: '서울 영등포구 영중로 15', lat: 37.5172, lng: 126.9032, type: '소매업', vacantMonths: 20 },
  { id: 6, name: '강남 가로수길 점포', region: '서울', district: '강남구', address: '서울 강남구 도산대로13길 8', lat: 37.5200, lng: 127.0234, type: '카페', vacantMonths: 2 },
  { id: 7, name: '이태원 상권 상가', region: '서울', district: '용산구', address: '서울 용산구 이태원로 177', lat: 37.5347, lng: 126.9945, type: '음식점', vacantMonths: 11 },
  { id: 8, name: '잠실 상권 점포', region: '서울', district: '송파구', address: '서울 송파구 올림픽로 300', lat: 37.5133, lng: 127.1028, type: '서비스업', vacantMonths: 7 },
  { id: 9, name: '서초 교대역 상가', region: '서울', district: '서초구', address: '서울 서초구 서초대로 219', lat: 37.4936, lng: 127.0145, type: '음식점', vacantMonths: 5 },
  { id: 10, name: '광화문 상권 사무실', region: '서울', district: '종로구', address: '서울 종로구 세종대로 149', lat: 37.5722, lng: 126.9767, type: '사무실', vacantMonths: 9 },

  // 부산
  { id: 11, name: '해운대 해변 상가', region: '부산', district: '해운대구', address: '부산 해운대구 해운대해변로 264', lat: 35.1586, lng: 129.1603, type: '음식점', vacantMonths: 5 },
  { id: 12, name: '광복동 패션 매장', region: '부산', district: '중구', address: '부산 중구 광복로 55', lat: 35.0988, lng: 129.0320, type: '소매업', vacantMonths: 12 },
  { id: 13, name: '서면 카페', region: '부산', district: '부산진구', address: '부산 부산진구 서면로 68', lat: 35.1580, lng: 129.0599, type: '카페', vacantMonths: 4 },

  // 대구
  { id: 14, name: '동성로 상권', region: '대구', district: '중구', address: '대구 중구 동성로2가 88', lat: 35.8689, lng: 128.5944, type: '카페', vacantMonths: 7 },
  { id: 15, name: '수성못 인근 점포', region: '대구', district: '수성구', address: '대구 수성구 두산동 123', lat: 35.8242, lng: 128.6308, type: '음식점', vacantMonths: 9 },

  // 인천
  { id: 16, name: '구월동 상가', region: '인천', district: '남동구', address: '인천 남동구 구월동 1455', lat: 37.4485, lng: 126.7318, type: '서비스업', vacantMonths: 6 },
  { id: 17, name: '송도 신도시 점포', region: '인천', district: '연수구', address: '인천 연수구 송도동 24', lat: 37.3844, lng: 126.6564, type: '카페', vacantMonths: 3 },

  // 경기
  { id: 18, name: '수원 영통 상가', region: '경기', district: '수원시 영통구', address: '경기 수원시 영통구 영통로 156', lat: 37.2577, lng: 127.0772, type: '음식점', vacantMonths: 8 },
  { id: 19, name: '분당 정자동 점포', region: '경기', district: '성남시 분당구', address: '경기 성남시 분당구 정자동 178', lat: 37.3616, lng: 127.1146, type: '카페', vacantMonths: 5 },
  { id: 20, name: '일산 상권', region: '경기', district: '고양시 일산서구', address: '경기 고양시 일산서구 주엽동 85', lat: 37.6729, lng: 126.7649, type: '소매업', vacantMonths: 11 },
];

const regionData: Record<string, string[]> = {
  '전체': [],
  '서울': ['전체', '강남구', '마포구', '서대문구', '종로구', '영등포구', '용산구', '송파구', '서초구'],
  '부산': ['전체', '해운대구', '중구', '부산진구'],
  '대구': ['전체', '중구', '수성구'],
  '인천': ['전체', '남동구', '연수구'],
  '경기': ['전체', '수원시 영통구', '성남시 분당구', '고양시 일산서구'],
};

const regionKeys = Object.keys(regionData);

function getMarkerColor(months: number) {
  if (months >= 12) return 'bg-red-500';
  if (months >= 6) return 'bg-orange-500';
  return 'bg-emerald-500';
}

export function MapPage() {
  const navigate = useNavigate();
  const [selectedStore, setSelectedStore] = useState<typeof stores[0] | null>(null);
  const [selectedRegion, setSelectedRegion] = useState('전체');
  const [selectedDistrict, setSelectedDistrict] = useState('전체');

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

  // 선택한 지역에 따라 상가 필터링
  const filteredStores = useMemo(() => {
    return stores.filter((s) => {
      const matchRegion = selectedRegion === '전체' || s.region === selectedRegion;
      const matchDistrict = selectedDistrict === '전체' || s.district === selectedDistrict;
      return matchRegion && matchDistrict;
    });
  }, [selectedRegion, selectedDistrict]);

  // 지역별 중심 좌표
  const regionCenters: Record<string, { lat: number; lng: number }> = {
    '전체': { lat: 37.5665, lng: 127.5 },
    '서울': { lat: 37.5665, lng: 126.9780 },
    '부산': { lat: 35.1796, lng: 129.0756 },
    '대구': { lat: 35.8714, lng: 128.6014 },
    '인천': { lat: 37.4563, lng: 126.7052 },
    '경기': { lat: 37.4138, lng: 127.5183 },
  };

  const centerCoords = regionCenters[selectedRegion] || regionCenters['전체'];

  // 위도/경도를 픽셀 좌표로 변환 (간단한 변환)
  const latToY = (lat: number) => {
    const scale = 800; // 지도 높이
    const offset = (centerCoords.lat - lat) * scale * 100;
    return scale / 2 + offset;
  };

  const lngToX = (lng: number) => {
    const scale = 1000; // 지도 너비
    const offset = (lng - centerCoords.lng) * scale * 80;
    return scale / 2 + offset;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-background pt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">

        {/* Page header */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-3">
            <MapPin className="w-5 h-5 text-primary" />
            <span className="text-sm text-primary font-medium">공실 상가 위치 현황</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-3">지도</h1>
          <p className="text-muted-foreground">지도에서 공실 상가 위치를 확인하세요</p>
        </div>

        {/* Region filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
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

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">

          {/* Map Area */}
          <div className="lg:col-span-3 bg-card border border-border/50 rounded-2xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-foreground">
                {selectedRegion === '전체' ? '전국' : selectedRegion} 공실 상가 분포
                {selectedDistrict !== '전체' && ` - ${selectedDistrict}`}
              </h2>
              <div className="flex items-center gap-4 text-xs">
                <div className="flex items-center gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
                  <span className="text-muted-foreground">단기 (&lt;6개월)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-orange-500"></div>
                  <span className="text-muted-foreground">중기 (6-12개월)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-red-500"></div>
                  <span className="text-muted-foreground">장기 (12개월+)</span>
                </div>
              </div>
            </div>

            {/* Map container */}
            <div className="relative w-full h-[600px] bg-secondary/20 rounded-xl border border-border/30 overflow-hidden">
              {/* Background map placeholder */}
              <div className="absolute inset-0 bg-gradient-to-br from-blue-50/50 via-emerald-50/30 to-yellow-50/20 dark:from-blue-950/20 dark:via-emerald-950/10 dark:to-yellow-950/10">
                {/* Grid lines for map effect */}
                <div className="absolute inset-0 opacity-10">
                  {Array.from({ length: 20 }).map((_, i) => (
                    <div key={`h-${i}`} className="absolute w-full h-px bg-border" style={{ top: `${i * 5}%` }} />
                  ))}
                  {Array.from({ length: 20 }).map((_, i) => (
                    <div key={`v-${i}`} className="absolute h-full w-px bg-border" style={{ left: `${i * 5}%` }} />
                  ))}
                </div>

                {/* Center indicator */}
                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                  <Navigation className="w-8 h-8 text-primary/20" />
                </div>
              </div>

              {/* Store markers */}
              {filteredStores.map((store) => (
                <button
                  key={store.id}
                  onClick={() => setSelectedStore(store)}
                  className={`absolute transform -translate-x-1/2 -translate-y-1/2 transition-all duration-200 ${
                    selectedStore?.id === store.id ? 'scale-125 z-20' : 'hover:scale-110 z-10'
                  }`}
                  style={{
                    left: `${lngToX(store.lng) / 10}%`,
                    top: `${latToY(store.lat) / 8}%`,
                  }}
                >
                  <div className="relative">
                    <div className={`w-4 h-4 rounded-full ${getMarkerColor(store.vacantMonths)} shadow-lg ring-2 ring-white dark:ring-gray-800`} />
                    {selectedStore?.id === store.id && (
                      <div className="absolute top-6 left-1/2 transform -translate-x-1/2 whitespace-nowrap bg-white dark:bg-gray-800 border border-border shadow-lg rounded-lg px-3 py-2 z-30">
                        <div className="text-xs font-semibold text-foreground">{store.name}</div>
                        <div className="text-xs text-muted-foreground mt-1">{store.type} · {store.vacantMonths}개월</div>
                      </div>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Store List */}
          <div className="space-y-3">
            <div className="bg-card border border-border/50 rounded-2xl p-4 shadow-sm">
              <h3 className="text-sm font-semibold text-foreground mb-3">
                공실 상가 목록 ({filteredStores.length}개)
              </h3>
              <div className="space-y-2 max-h-[600px] overflow-y-auto pr-2">
                {filteredStores.length > 0 ? filteredStores.map((store) => (
                  <button
                    key={store.id}
                    onClick={() => {
                      setSelectedStore(store);
                      navigate(`/search/${store.id}`);
                    }}
                    className={`w-full text-left p-3 rounded-lg border transition-all duration-200 ${
                      selectedStore?.id === store.id
                        ? 'bg-primary/10 border-primary/30'
                        : 'bg-secondary/30 border-border/30 hover:bg-secondary/50'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${getMarkerColor(store.vacantMonths)}`} />
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-semibold text-foreground truncate">{store.name}</div>
                        <div className="text-xs text-muted-foreground mt-0.5">{store.type}</div>
                        <div className="text-xs text-muted-foreground mt-0.5">공실 {store.vacantMonths}개월</div>
                      </div>
                    </div>
                  </button>
                )) : (
                  <div className="text-center py-10 text-muted-foreground">
                    <MapPin className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    <p className="text-sm">해당 지역에 공실 상가가 없습니다</p>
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
