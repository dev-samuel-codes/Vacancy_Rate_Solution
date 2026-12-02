# 동네채움 (Dongne Chaeum)

> 서울 상권 데이터와 머신러닝 모델을 결합해 **3개월 후 업종 보정 공실률**을 예측하고, 검색·지도·창업 판단 화면으로 제공하는 풀스택 프로토타입입니다.

## 프로젝트 개요

동네채움은 상권명, 상가 유형, 업종별 최신 지표를 조회하고 저장된 회귀 모델을 통해 향후 공실 위험을 비교할 수 있도록 만든 웹 애플리케이션입니다.

| 구분 | 내용 |
|---|---|
| 분석 지역 | 서울 |
| 예측 단위 | 상권 그룹·상권명·상가 유형·업종 조합 |
| 예측 시점 | 현재 기준 3개월 후 |
| 예측 타깃 | 업종 보정 공실률 |
| 회귀 모델 | 상권 공실률·업종 보정 추정과 경량 히스토그램 그래디언트 부스팅을 결합한 분기 모델 |
| 프론트엔드 | React, Vite, Tailwind CSS, Recharts |
| 백엔드 | FastAPI, pandas, scikit-learn, joblib |

> [!IMPORTANT]
> 학습된 모델, 전처리기, 평가 결과는 [backend/models](backend/models)에 포함되어 있습니다. 처음 복제한 환경에서는 Python 의존성을 설치하고 `python backend/scripts/build_dataset.py`로 서울 상권 CSV를 생성한 뒤 서버를 시작하세요.

## 주요 기능

### 1. 서울 상권 공실률 예측

- 상권 그룹, 상권명, 상가 유형, 업종을 선택해 예측
- 현재 공실률과 3개월 후 예측 공실률 비교
- 예상 증감 폭을 `%p` 단위로 표시
- 같은 상권의 업종별 예측 결과를 차트로 비교

### 2. 상권 검색과 상세 분석

- 상권명과 업종 키워드 검색
- 상권 그룹, 상가 유형, 업종 필터
- 최근 12개 관측치의 공실률 추이 제공
- 임대료, 사업체 수, 1년 이상 생존율, 폐업 빈도 표시

### 3. 서울 행정구 지도

- 서울 25개 구를 SVG 지도에서 선택
- 구별 현재 평균과 3개월 후 예측 평균 비교
- 위험도가 높은 상권을 우선순위로 표시
- 상세 상권 페이지로 이동

### 4. 창업 적합도

- 희망 상권과 업종 선택
- 보유 예산 입력
- 공실 안정성, 생존율, 폐업 안정성, 예산 적합성, 임대료 부담을 종합한 적합도 제공
- 같은 상권의 업종별 예측 공실률과 생존율 비교

## 기능별 해석 범위

모든 화면이 동일한 수준의 모델 결과를 제공하는 것은 아닙니다.

| 기능 | 계산 방식 | 해석 시 주의점 |
|---|---|---|
| 3개월 공실률 예측 | 학습된 회귀 모델 | 데이터와 모델 버전에 종속됩니다. |
| 위험도 | 예측값과 증감 폭에 대한 규칙 | 별도의 분류 모델 결과가 아닙니다. |
| 창업 적합도 | 공실률·생존율·폐업 빈도·임대료·예산의 휴리스틱 점수 | 실제 매출, 권리금, 경쟁 점포, 유동인구 현장조사를 대체하지 않습니다. |
| 로그인 | 브라우저 `localStorage` 기반 데모 | 실제 인증이나 보안 기능이 아닙니다. |

## 시스템 구조

```mermaid
flowchart LR
    USER[사용자] --> WEB[React + Vite]
    WEB -->|REST /api| API[FastAPI]
    API --> SERVICE[VacancyModelService]
    SERVICE --> MODEL[분기 공실률 앙상블]
    SERVICE --> DATA[서울 상권 CSV]
    SERVICE -. 선택적 주소 검색 .-> VWORLD[VWorld API]
```

### 요청 흐름

1. 프론트엔드가 `/api/options`에서 선택 가능한 상권·상가 유형·업종을 불러옵니다.
2. 사용자가 조건을 선택하면 `/api/prediction`, `/api/markets`, `/api/districts`를 호출합니다.
3. 백엔드는 CSV의 최신 시점 행을 고르고 저장한 모델의 입력 스키마에 맞춰 관측값과 과거 요약 지표를 전달합니다.
4. 저장된 모델이 3개월 후 업종 보정 공실률을 반환합니다.
5. 서비스 계층이 현재 공실률, 변화량, 위험도, 부가 지표를 결합해 응답합니다.

## 머신러닝 파이프라인

### 데이터와 예측 단위

2026년 11월 30일 기준 공식 자료로 서울 상권의 분기 패널을 재구성했습니다. 2021년 2분기부터 2026년 3분기까지 325,580행으로, 25개 자치구, 73개 세부 상권, 3개 상가 유형, 100개 업종을 포함합니다. 공식 통계의 상권·유형 조합에 점포가 있는 업종을 연결했습니다. 최신 분기의 조합은 16,786개입니다.

- 한국부동산원 상업용부동산 임대동향조사의 분기 공실률과 ㎡당 월 임대료를 사용합니다. 조사상권별로 공개된 실측 공실률의 구분은 건물 유형까지입니다. 서비스의 임대료 단위는 천원/㎡입니다. [2024년 2분기 통계표](https://www.reb.or.kr/r-one/portal/bbs/rpt/downloadAttachFile.do?bbsCd=RPT&seq=3366&fileSeq=3706) · [2026년 3분기 통계표](https://www.reb.or.kr/r-one/portal/bbs/rpt/downloadAttachFile.do?bbsCd=RPT&seq=3996&fileSeq=5066)
- 서울시 자료에서 자치구·업종별 점포와 개폐업, 자치구별 연령대별 길단위인구, 자치구·업종별 신생기업 1년 생존율을 결합합니다. 분모가 없거나 폐업건수가 점포수를 초과하면 보정 대상에서 제외합니다. 미공표 생존율은 결측으로 처리합니다. [점포](https://data.seoul.go.kr/dataList/OA-22173/S/1/datasetView.do) · [길단위인구](https://data.seoul.go.kr/dataList/OA-22179/S/1/datasetView.do) · [생존율](https://golmok.seoul.go.kr/stateArea.do)
- 자치구 경계에 걸친 상권은 면적이 가장 많이 겹치는 구로 연결합니다. 경계는 한국부동산원 통계지도와 서울시 상권분석서비스의 자치구 도형을 사용했습니다. 상권별 교차 면적 비율은 `backend/scripts/market_districts.csv`에 있습니다. 과거 시점에도 같은 대표구를 적용하므로 경계가 바뀐 상권은 근사치입니다. [한국부동산원 통계지도](https://www.reb.or.kr/r-one/portal/gis/rcsGisViewerPage.do) · [서울시 자치구 경계](https://data.seoul.go.kr/dataList/OA-22161/S/1/datasetView.do)

### 업종 보정식과 시점

기존 발표자료에 기록된 214개 피처의 전체 목록과 당시 업종 보정 산식은 회수하지 못했습니다. 다음 식은 이번 재구축에서 정의한 대리지표입니다. `v`는 해당 분기 상권·상가 유형의 조사 공실률(%), `n`과 `c`는 전 분기 대표 자치구 내 해당 업종의 점포수와 폐업건수, `r`은 같은 구에서 유효한 모든 업종의 폐업건수 합을 점포수 합으로 나눈 비율입니다.

```text
업종 보정 공실률(%) = clip(v + 100 × (c − n × r) / (n + 20), 0, 100)
```

점포가 적은 업종은 보정 폭을 줄이도록 구 평균 폐업률에 해당하는 점포 20개를 가정했습니다. 20은 재구축에서 선택한 평활 상수입니다. 검증 점수는 이 식으로 계산한 미래 지표에 대한 오차이며 업종별 현장 실측 공실률에 대한 오차는 알 수 없습니다.

상권 관측분기 `q`에 서울시의 `q−1` 지표를 결합하고 동일 조합의 `q+1` 업종 보정률을 예측합니다. 3개월은 분기 기준일 사이의 간격입니다. 공표 후 실제 이용할 수 있는 선행 기간은 자료의 발표 시점에 따라 짧아집니다. 2026년 11월에 받은 자료로 과거를 평가해 당시 공표본과의 개정 차이가 있을 수 있습니다. 과거 변화량에는 실측 가능한 3개월·12개월 간격만 사용합니다. 2022년 1분기, 2024년 3분기, 2026년 3분기의 조사 개편 경계에서 타깃과 과거 변화량을 단절합니다. [조사 연혁](https://www.reb.or.kr/reb/cm/cntnts/cntntsView.do?cntntsId=1049&mi=10335&statId=S237220284) · [2026년 개편 고시](https://law.go.kr/flDownload.do?flSeq=169018435)

### 학습과 검증

2026년 12월 2일 업데이트한 분기 모델은 두 예측의 평균을 사용합니다. 한쪽은 상권별 조사 공실률과 자치구·업종별 폐업 보정량을 따로 예측해 합산합니다. 상권별 변화량 모델에는 한국부동산원 원본에서 복원한 2013년 1분기~2021년 1분기의 시장 관측 1,890건을 추가했고, 예측 변화량의 절반을 현재 공실률에 반영합니다. 폐업 보정량에는 직전 분기까지의 점포·폐업 건수, 계절성, 서울 동종업종·구별 추세를 사용합니다. 다른 한쪽은 업종의 과거 중앙값·최근 추세를 바탕으로 얕은 그래디언트 부스팅으로 예측 오차를 보정합니다. 출력은 0~100% 범위의 다음 분기 업종 보정 공실률입니다.

2023~2024년에 예측 시점을 한 분기씩 앞으로 옮겨 7개 목표 분기에서 검증했습니다. 각 시점에는 그때까지의 정답만 학습했고 표본 개편 직후의 연결 쌍은 제외했습니다. 가중치 조합 81개를 비교해 분기별 MAE 평균이 최저값에서 0.003%p 이내인 후보 가운데 분기별 RMSE 평균이 가장 낮은 구성을 선택했습니다. 최종 모델은 2024년 4분기까지 확인된 상권·업종 정답 165,635행으로 적합했습니다. 이후 분기의 예측 때는 그때까지 관측된 공실률과 전 분기까지의 서울시 점포 자료를 사용합니다.

| 동일 테스트 83,386건 | MAE | R² | ±1%p 이내 | ±2%p 이내 |
|---|---:|---:|---:|---:|
| 개선 모델 | 1.767%p | 0.774 | 49.8% | 71.3% |
| 이전 배포 모델 | 2.099%p | 0.736 | 39.0% | 64.4% |
| 현재값 유지 | 1.985%p | 0.738 | 44.1% | 65.8% |

테스트 정답은 2025년 2분기~2026년 2분기의 5개 분기입니다. 다섯 분기 각각에서 개선 모델의 MAE가 이전 모델 및 현재값 유지보다 작았습니다. 개발 단계의 전체 109,331건에서는 MAE 1.671%p, R² 0.788이었습니다. 이전 모델의 학습 종료일을 2024년 4분기로 맞춰 재학습한 비교에서도 테스트 MAE는 2.098%p였습니다.

평가값은 위에서 정의한 업종 보정 대리지표입니다. 같은 상권·상가 유형의 실측값을 여러 업종이 공유합니다. 이번 모델은 후보 선택 후 테스트를 진행했으며, 이전 모델의 같은 기간 종합 성능은 개발 시작 전부터 알려져 있었습니다. 2026년 3분기의 최신 입력은 표본 개편 후 첫 관측입니다. 개편 후 첫 예측 대상인 2026년 4분기의 성능은 실측 발표 후에 확인할 수 있습니다. 분기별 지표·적중률·모델 선택 기록은 `backend/models/metrics.json`에 있습니다.

## 위험도 규칙

백엔드 서비스는 모델의 연속형 예측값을 다음 규칙으로 변환합니다.

| 위험도 | 조건 |
|---|---|
| 높음 | 예측 공실률이 12% 이상이거나 현재보다 1.5%p 이상 증가 |
| 보통 | 예측 공실률이 8% 이상이거나 현재보다 0.5%p 이상 증가 |
| 낮음 | 위 조건에 해당하지 않음 |

이 위험도는 설명 편의를 위한 서비스 규칙이며, 별도로 학습된 위험도 분류 모델이 아닙니다.

## 프로젝트 구조

```text
.
├── backend/
│   ├── app/
│   │   ├── main.py             # FastAPI 엔드포인트
│   │   ├── services.py         # 데이터 로딩, 추론, 집계, 좌표 처리
│   │   ├── predictor.py        # 단건 예측 함수
│   │   └── schemas.py
│   ├── scripts/
│   │   └── train_model.py      # 모델 학습 및 평가
│   ├── data/                   # 로컬 데이터, Git 미추적
│   ├── models/                 # 학습 모델, 전처리기, 평가 결과
│   └── requirements.txt
├── src/
│   ├── app/
│   │   ├── components/         # 공통 UI와 서울 지도
│   │   ├── lib/api.ts          # 백엔드 API 클라이언트
│   │   ├── pages/              # 검색, 지도, 예측, 창업 적합도 등
│   │   └── routes.tsx
│   ├── main.tsx
│   └── styles/
├── main.py                     # `backend.app.main:app` 진입점
├── package.json
├── vite.config.ts
├── .env.example
└── docker-compose.prod.yml     # 현재 구조와 맞지 않는 이전 배포 초안
```

## 로컬 실행

### 1. 저장소 복제

```bash
git clone https://github.com/dev-samuel-codes/Vacancy_Rate_Solution.git
cd Vacancy_Rate_Solution
```

### 2. 환경 변수 파일 생성

macOS 또는 Linux:

```bash
cp .env.example .env
```

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

최소 로컬 구성은 다음과 같습니다.

```dotenv
VITE_API_BASE_URL=http://127.0.0.1:8000/api
VITE_VWORLD_API_KEY=
VITE_VWORLD_LAYER=Base
```

VWorld 키가 없으면 백엔드는 실제 좌표 대신 서울 중심 주변에 생성한 추정 배치 좌표를 사용합니다. 이 좌표는 지도 UI를 유지하기 위한 값이며 실제 상권 위치가 아닙니다.

### 3. Python 환경 구성

macOS 또는 Linux:

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -r backend/requirements.txt
mkdir -p backend/data backend/models
```

Windows PowerShell:

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
py -m pip install --upgrade pip
py -m pip install -r backend/requirements.txt
New-Item -ItemType Directory -Force backend/data, backend/models
```

### 4. 예측용 데이터 준비

프로젝트 루트에서 다음 명령을 실행합니다. 수집기는 한국부동산원·서울시 공개자료를 받아 `backend/data/raw/`에 보관하고, 모델이 읽는 `backend/data/vacancy_rate_model_reinforce_dataset.csv`를 생성합니다. 기존 원본 캐시가 있으면 재사용합니다.

```bash
python backend/scripts/build_dataset.py
```

예측에는 저장소에 포함된 `backend/models/model.pkl`과 `preprocessor.pkl`을 사용합니다. 모델을 다시 학습하려는 경우에만 다음 명령을 실행합니다. 실행하면 모델 파일과 `metrics.json`이 갱신됩니다.

```bash
python backend/scripts/train_model.py
```

공식 기관이 과거 자료를 개정하면 다시 수집한 값이 달라질 수 있습니다. 동일한 평가 결과를 재현하려면 학습에 사용한 원본 캐시 다섯 파일과 상권 매핑을 보존하세요.

### 5. 백엔드 실행

프로젝트 루트에서 실행합니다.

```bash
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

확인 주소:

- Health Check: `http://127.0.0.1:8000/api/health`
- Swagger UI: `http://127.0.0.1:8000/docs`

### 6. 프론트엔드 실행

새 터미널에서 Node.js 22와 npm을 사용해 실행합니다.

```bash
npm ci
npm run dev
```

브라우저에서 `http://localhost:5173`에 접속합니다.

프로덕션 프론트엔드 빌드:

```bash
npm run build
```

## 환경 변수

| 변수 | 현재 용도 |
|---|---|
| `VITE_API_BASE_URL` | 프론트엔드가 호출할 FastAPI 기본 주소 |
| `VITE_VWORLD_API_KEY` | 프론트엔드와 백엔드의 VWorld 검색 키 |
| `VWORLD_API_KEY` | 백엔드에서 사용할 수 있는 대체 VWorld 키 |
| `VITE_VWORLD_LAYER` | VWorld 지도 레이어 설정 |

`.env.example`에는 데이터베이스, Supabase, 공공데이터 동기화 관련 변수도 포함되어 있지만 현재 추적된 FastAPI 서비스에는 해당 기능이 연결되어 있지 않습니다. 또한 CORS 허용 주소는 현재 `backend/app/main.py`에 로컬 주소로 직접 정의되어 있으므로 외부 배포 시 수정이 필요합니다.

## API

| Method | Endpoint | 설명 |
|---|---|---|
| `GET` | `/api/health` | 모델, 데이터 행 수, 최신 기준일 확인 |
| `GET` | `/api/options` | 상권 그룹, 상권명, 상가 유형, 업종 선택지 |
| `GET` | `/api/markets` | 조건별 상권 검색과 일괄 예측 |
| `GET` | `/api/districts` | 행정구 단위 평균 예측과 상위 상권 |
| `GET` | `/api/prediction` | 특정 상권·상가 유형·업종 조합의 단건 예측 |
| `GET` | `/api/markets/{record_id}` | 상권 상세 정보와 최근 12개 관측치 |

### 단건 예측 예시

```bash
curl --get "http://127.0.0.1:8000/api/prediction" \
  --data-urlencode "market_group=강남" \
  --data-urlencode "market_name=예시 상권" \
  --data-urlencode "building_type_label=중대형상가" \
  --data-urlencode "business_type=분식"
```

실제 값은 로컬 CSV에 존재하는 조합으로 교체해야 합니다.

## 화면 경로

| 경로 | 화면 |
|---|---|
| `/` | 홈 |
| `/map` | 서울 구별 예측 지도 |
| `/search` | 상권 검색 |
| `/search/:id` | 상권 상세 |
| `/prediction` | 3개월 공실률 예측 |
| `/startup` | 창업 적합도 |
| `/login` | 데모 로그인·회원가입 |

## 알려진 제한사항

1. 새로 복제한 환경에서 예측용 CSV를 처음 생성할 때 공식 데이터 서비스에 접속할 수 있어야 합니다.
2. `START_SERVER.cmd`가 참조하는 `scripts/start-dev.ps1`은 현재 저장소에 없습니다.
3. `docker-compose.prod.yml`은 존재하지 않는 `frontend/` 디렉터리와 Docker 빌드 구성을 참조하므로 현재 상태로는 실행할 수 없습니다.
4. 로그인은 서버 인증이 아니라 브라우저 `localStorage`만 사용하는 UI 데모입니다.
5. 창업 적합도는 공실률·생존율·임대료·예산 등을 조합한 휴리스틱 점수입니다.
6. VWorld 키가 없을 때 표시되는 좌표는 실제 지리 좌표가 아닙니다.
7. 자동화된 테스트와 CI 구성이 아직 포함되어 있지 않습니다.
8. 별도의 `LICENSE` 파일이 없습니다.

현재 저장소에서는 Docker보다 위의 로컬 실행 절차를 사용하는 것이 안전합니다.

## 디자인과 외부 자산

프론트엔드는 Figma Make 기반 디자인에서 시작했으며, shadcn/ui 구성요소와 Unsplash 이미지를 사용합니다. 세부 라이선스와 출처는 [`ATTRIBUTIONS.md`](./ATTRIBUTIONS.md)를 확인하십시오.

기존 Figma 디자인:

- [동네채움 frontend](https://www.figma.com/design/EOPns6jYsiF8kCjHLxdWOT/%EB%8F%99%EB%84%A4%EC%B1%84%EC%9B%80-frontend)

## 라이선스

프로젝트 자체의 재사용 조건을 정의하는 라이선스는 아직 명시되어 있지 않습니다. 코드 공개 범위와 재배포 조건을 명확히 하려면 별도의 `LICENSE` 파일을 추가해야 합니다.
