# 동네채움 (Dongne Chaeum)

> 서울 상권 데이터와 머신러닝 모델을 결합해 **3개월 후 업종 보정 공실률**을 예측하고, 검색·지도·정책 시나리오·창업 판단 화면으로 제공하는 풀스택 프로토타입입니다.

## 프로젝트 개요

동네채움은 상권명, 상가 유형, 업종별 최신 지표를 조회하고 저장된 회귀 모델을 통해 향후 공실 위험을 비교할 수 있도록 만든 웹 애플리케이션입니다.

| 구분 | 내용 |
|---|---|
| 분석 지역 | 서울 |
| 예측 단위 | 상권 그룹·상권명·상가 유형·업종 조합 |
| 예측 시점 | 현재 기준 3개월 후 |
| 예측 타깃 | 업종 보정 공실률 |
| 회귀 모델 | `HistGradientBoostingRegressor` |
| 프론트엔드 | React, Vite, Tailwind CSS, Recharts |
| 백엔드 | FastAPI, pandas, scikit-learn, joblib |

> [!IMPORTANT]
> 이 저장소는 원본 데이터와 학습 산출물을 포함하지 않습니다. `backend/data/`와 `backend/models/*.pkl`이 Git에서 제외되어 있으므로, 저장소를 복제한 직후에는 백엔드가 실행되지 않습니다. 아래 안내에 따라 데이터셋과 모델 파일을 준비해야 합니다.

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

### 4. 정책 시나리오

- 임대료 지원율
- 창업 지원금
- 세금 감면율
- 리모델링 지원금

저장된 모델 예측값을 기준선으로 두고 사용자가 설정한 정책 변수의 가정 효과를 반영합니다.

### 5. 창업 적합도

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
| 정책 시뮬레이션 | 프론트엔드의 가정식 | 인과 효과나 정책 성과를 검증한 모델이 아닙니다. |
| 창업 적합도 | 공실률·생존율·폐업 빈도·임대료·예산의 휴리스틱 점수 | 실제 매출, 권리금, 경쟁 점포, 유동인구 현장조사를 대체하지 않습니다. |
| 로그인 | 브라우저 `localStorage` 기반 데모 | 실제 인증이나 보안 기능이 아닙니다. |

## 시스템 구조

```mermaid
flowchart LR
    USER[사용자] --> WEB[React + Vite]
    WEB -->|REST /api| API[FastAPI]
    API --> SERVICE[VacancyModelService]
    SERVICE --> MODEL[HistGradientBoostingRegressor]
    SERVICE --> DATA[서울 상권 CSV]
    SERVICE -. 선택적 주소 검색 .-> VWORLD[VWorld API]
```

### 요청 흐름

1. 프론트엔드가 `/api/options`에서 선택 가능한 상권·상가 유형·업종을 불러옵니다.
2. 사용자가 조건을 선택하면 `/api/prediction`, `/api/markets`, `/api/districts`를 호출합니다.
3. 백엔드는 CSV의 최신 시점 행을 필터링하고 학습 당시의 원-핫 인코딩 컬럼에 맞춰 입력을 정렬합니다.
4. 저장된 모델이 3개월 후 업종 보정 공실률을 반환합니다.
5. 서비스 계층이 현재 공실률, 변화량, 위험도, 부가 지표를 결합해 응답합니다.

## 머신러닝 파이프라인

현재 `backend/scripts/train_model.py` 기준입니다.

### 타깃 생성

```python
target_industry_adjusted_vacancy_rate_3m = (
    data.groupby(["market_name", "building_type", "business_type"])
        ["target_industry_adjusted_vacancy_rate"]
        .shift(-3)
)
```

동일한 상권명·상가 유형·업종 조합의 3개 시점 이후 값을 회귀 타깃으로 사용합니다.

### 시간 기반 데이터 분할

| 데이터셋 | 기간 조건 |
|---|---|
| Train | `year <= 2023` |
| Validation | `year == 2024` |
| Test | `year >= 2025` |

무작위 분할이 아니라 시간 순서를 기준으로 분리해 미래 데이터가 학습 데이터에 섞이지 않도록 구성했습니다.

### 전처리

- 범주형 컬럼을 `pandas.get_dummies()`로 원-핫 인코딩
- Validation과 Test 컬럼을 Train 컬럼에 `reindex()`
- 학습 컬럼 목록과 범주형 컬럼 목록을 `preprocessor.pkl`에 저장
- 추론 시 동일한 컬럼 순서로 재구성

주요 범주형 컬럼은 다음과 같습니다.

- `region`
- `district`
- `district_source`
- `geo_level`
- `market_group`
- `market_name`
- `building_type`
- `building_type_label`
- `business_type`

### 모델 설정

```python
HistGradientBoostingRegressor(
    learning_rate=0.05,
    max_iter=300,
    max_leaf_nodes=100,
    random_state=42,
)
```

학습 후 다음 파일이 생성됩니다.

```text
backend/models/model.pkl
backend/models/preprocessor.pkl
```

### 평가 지표

학습 스크립트는 Train, Validation, Test 각각에 대해 다음 지표를 출력합니다.

- MAE
- 0이 아닌 타깃만 계산한 MAPE
- R²

고정 성능 수치는 현재 저장소에 데이터와 모델이 포함되어 있지 않아 재현 검증할 수 없으므로 README에 기록하지 않았습니다. 이전 일반 공실률 타깃 실험과 현재 업종 보정 공실률 타깃은 서로 다른 실험이므로 수치를 직접 비교하면 안 됩니다.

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
│   ├── models/                 # 모델 산출물, Git 미추적
│   └── requirements.txt
├── src/
│   ├── app/
│   │   ├── components/         # 공통 UI와 서울 지도
│   │   ├── lib/api.ts          # 백엔드 API 클라이언트
│   │   ├── pages/              # 검색, 지도, 예측, 시뮬레이션 등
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

### 4. 데이터와 모델 준비

다음 위치에 학습 데이터셋을 배치합니다.

```text
backend/data/vacancy_rate_model_reinforce_dataset.csv
```

CSV는 학습 스크립트와 서비스가 사용하는 컬럼을 포함해야 합니다. 특히 날짜·연도·상권·상가 유형·업종·업종 보정 공실률 관련 컬럼이 필요합니다.

기존 모델을 보유하고 있다면 아래 경로에 배치합니다.

```text
backend/models/model.pkl
backend/models/preprocessor.pkl
```

모델을 새로 학습하려면 다음 명령을 실행합니다.

```bash
python backend/scripts/train_model.py
```

학습 스크립트 마지막에는 실제값과 예측값의 산점도를 표시하는 Matplotlib 코드가 있습니다. GUI가 없는 서버 환경에서는 마지막 `display(...)` 호출을 비활성화하거나 비대화형 Matplotlib 백엔드를 사용해야 합니다.

### 5. 백엔드 실행

프로젝트 루트에서 실행합니다.

```bash
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

확인 주소:

- Health Check: `http://127.0.0.1:8000/api/health`
- Swagger UI: `http://127.0.0.1:8000/docs`

### 6. 프론트엔드 실행

새 터미널에서 실행합니다.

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
| `/simulation` | 정책 시나리오 |
| `/startup` | 창업 적합도 |
| `/login` | 데모 로그인·회원가입 |

## 알려진 제한사항

1. 데이터셋과 모델 파일이 공개 저장소에 포함되어 있지 않습니다.
2. `START_SERVER.cmd`가 참조하는 `scripts/start-dev.ps1`은 현재 저장소에 없습니다.
3. `docker-compose.prod.yml`은 존재하지 않는 `frontend/` 디렉터리와 Docker 빌드 구성을 참조하므로 현재 상태로는 실행할 수 없습니다.
4. 로그인은 서버 인증이 아니라 브라우저 `localStorage`만 사용하는 UI 데모입니다.
5. 정책 시뮬레이션과 창업 적합도는 검증된 인과 모델이 아니라 휴리스틱 계산입니다.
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
