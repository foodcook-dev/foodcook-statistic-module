# foodcook-static-module

푸드쿡 관리자(ERP / 대시보드)에 **iframe으로 삽입되는 정적 페이지 모듈**입니다.
정산 대시보드, 통합매출 대시보드, 야채 매입, 사용자 통합 관리, 부분 환불 등록 화면을 제공하며,
GitHub Pages(`finance.cookdashboard.com`)로 배포됩니다.

## 기술 스택

| 구분            | 사용 기술                                            |
| --------------- | ---------------------------------------------------- |
| 프레임워크      | React 19, TypeScript, Vite 6                         |
| 라우팅          | react-router-dom 7 (`HashRouter`)                    |
| 서버 상태       | TanStack Query 5, axios                              |
| 클라이언트 상태 | zustand (alert / confirm / spinner)                  |
| UI              | Tailwind CSS 4, shadcn/ui(Radix UI), lucide-react    |
| 그리드 / 차트   | AG Grid, AG Charts, react-spreadsheet                |
| 기타            | date-fns, dayjs, react-toastify, 카카오 우편번호 API |

## 시작하기

```bash
yarn install        # 패키지 매니저: yarn 1.22.x
yarn dev            # 개발 서버 실행 (--mode development)
```

### 환경 변수

`.env.development` / `.env.production` 파일이 필요합니다. (git에 포함되지 않음)

| 변수                     | 설명                                                            |
| ------------------------ | --------------------------------------------------------------- |
| `VITE_API_URL`           | 대시보드 API 기본 주소 (`API` 인스턴스)                         |
| `VITE_ERP_BASE_URL`      | ERP API 주소 — 야채 매입, 사용자 통합 관리 (`ERP_API` 인스턴스) |
| `VITE_TEST_ERP_BASE_URL` | 테스트 서버 ERP API 주소 (`TEST_ERP_API` 인스턴스)              |
| `VITE_APP_ENV`           | 실행 환경 구분 값                                               |

## 스크립트

| 명령어           | 설명                                       |
| ---------------- | ------------------------------------------ |
| `yarn dev`       | 개발 서버 실행                             |
| `yarn build`     | 타입 체크 후 프로덕션 빌드 (`dist/`)       |
| `yarn build:dev` | 개발 환경 변수로 빌드                      |
| `yarn preview`   | 빌드 결과물 미리보기                       |
| `yarn lint`      | ESLint 검사                                |
| `yarn deploy`    | 프로덕션 빌드 후 `gh-pages`로 `dist/` 배포 |

## 페이지(라우트)

`HashRouter`를 사용하므로 실제 URL은 `https://finance.cookdashboard.com/#/<경로>` 형태입니다.

| 경로                                                              | 화면                     |
| ----------------------------------------------------------------- | ------------------------ |
| `/`, `/integrated`                                                | 매입사 정산 — 통합       |
| `/direct`                                                         | 매입사 정산 — 직매입     |
| `/consignment`                                                    | 매입사 정산 — 위탁매입   |
| `/dashboard/main`                                                 | 통합매출 대시보드 (메인) |
| `/dashboard/sales`                                                | 통합매출 대시보드 (매출) |
| `/purchase/vegetable`                                             | 야채 매입                |
| `/user-management`                                                | 사용자 통합 관리 — 목록  |
| `/user-management/create`                                         | 사용자 등록              |
| `/user-management/:id`                                            | 사용자 상세              |
| `/user-management/:id/edit`                                       | 사용자 정보 수정         |
| `/user-management/:id/sales-company/create`                       | 판매사업자 등록          |
| `/user-management/sales-company/:companyId/edit`                  | 판매사업자 수정          |
| `/user-management/sales-company/:companyId/branch/create`         | 판매 지점 등록           |
| `/user-management/sales-company/:companyId/branch/:branchId/edit` | 판매 지점 수정           |
| `/partial-refund`                                                 | 부분 환불 등록           |

라우트 정의: [src/pages/Root.tsx](src/pages/Root.tsx)

### 견적서 프로토타입 (`quote.html`, 별도 진입점)

기존 화면과 섞이지 않도록 Vite 멀티 페이지의 별도 진입점으로 둡니다. 목데이터(`src/mock/`)와 `localStorage`로만 동작합니다.
UI는 cook-ui(`@foodcook/ui`) 디자인 시스템을 씁니다. 기획서는 [docs/quote-builder-plan.md](docs/quote-builder-plan.md), 실데이터 연결 이후 작업 기록은 [docs/견적서-작업기록.md](docs/견적서-작업기록.md)에 있습니다.

| 경로(개발: `http://localhost:5173/quote#<경로>`) | 화면                                    |
| ------------------------------------------------ | --------------------------------------- |
| `/?estimate=321`                                 | 견적서 작성(직원) — 3단계               |
| `/approvals`                                     | 결재함(관리자)                          |
| `/approvals/:requestId`                          | 결재 상세 — 승인 / 반려(줄별 수정 요청) |

- 계산 확인: `npx tsx --tsconfig tsconfig.app.json scripts/check-quote-calc.ts` (`src/mock/expected_totals.json`과 비교)

### 정산 백과사전 (`guide.html`, 별도 진입점)

정산을 잘 모르는 직원이 파트너사 정산 · 프랜차이즈 매출장려금 · 정성유통 브랜드 정산을 쉽게 찾아보는 읽기 전용 페이지입니다.
API 없이 정적 데이터(`src/settlement-guide/config/`)로 동작하고, UI는 cook-ui(`@foodcook/ui`)를 씁니다. 요율이 바뀌면 config 파일과 `BASE_MONTH`(기준 월)를 같이 고칩니다.

| 경로(개발: `http://localhost:5173/guide#<경로>`) | 화면                                             |
| ------------------------------------------------ | ------------------------------------------------ |
| `/` (`?term=`)                                   | 처음 보는 분께 — 돈의 흐름 · 용어 사전           |
| `/partners` (`?p=surang\|singsing\|janghan`)     | 파트너사 정산 — 수랑푸드 · 싱싱 · 장한유통       |
| `/incentive` (`?id=`)                            | 프랜차이즈 매출장려금 — 브랜드 표 · 상세 드로어  |
| `/jangsung` (`?brand=`)                          | 정성유통 브랜드 정산 — 단계별 풀이 · 미니 계산기 |
| `/notes`                                         | 헷갈리기 쉬운 점                                 |

- 위 막대 검색칸에 브랜드 이름을 넣으면 그 브랜드가 걸린 정산(물류수수료 · 매출장려금 · 정성유통 브랜드 정산)을 모두 보여 줍니다.
- 계산 확인: `npx tsx --tsconfig tsconfig.app.json scripts/check-guide-calc.ts` (노션 예시 금액과 비교)

### 장한유통 상품별 마진 (`margin.html`, 별도 진입점 · 시안)

장한유통이 상품마다 앱 사용료 · 물류수수료 · 매출장려금 · 본사 지급액 · 정성유통 장려금을 빼고 매입가까지 빼서 실제로 얼마를 남기는지 보여 주는 가상 대시보드입니다.
ERP 추출 엑셀 v2.3(v2 + 주문 앱 · 간선 여부, 주문번호는 v2.1 고객주문번호)을 목데이터(`src/janghan-margin/mock/`)로 바꿔 쓰고, 규칙은 정산 백과사전 config 를 그대로 가져옵니다. 계산 기준은 [docs/장한마진-대시보드-기준.md](docs/장한마진-대시보드-기준.md).

| 경로(개발: `http://localhost:5173/margin#<경로>`) | 화면                                                    |
| ------------------------------------------------- | ------------------------------------------------------- |
| `/a`                                              | 시안 A — 한 화면에 요약 · 브랜드별 · 품목별 · 확인 필요 |
| `/b` (`?tab=summary\|products\|check`)            | 시안 B — 탭 3개(요약 · 품목별 마진 · 확인 필요)         |

- 목데이터 다시 만들기: `python3 scripts/build-margin-mock.py <v2.3 엑셀 경로> <v2.1 엑셀 경로> <묶음상품 엑셀 경로>` (openpyxl 필요). 파일 3개가 생깁니다.
  - `rows.json` · `meta.json` — 상품 × 견적서 × 가맹/직영 집계(매장명 · 주문번호 없음).
  - `orders.json` — 주문 한 줄씩(주문일 · 주문번호 · 주문 앱 · 매장명 · 수량 · 단가 · 매입단가).
  - **세 파일 모두 `.gitignore`** 로 올리지 않습니다(용량이 크고 사내 판매 실데이터).
- 목데이터 받기: 다른 개발자는 담당자에게 세 파일을 받아 `src/janghan-margin/mock/` 에 두면 됩니다. `rows.json` · `meta.json` 이 없으면 화면에 안내 배너만 나오고(빌드는 됩니다), `orders.json` 만 없으면 상품 상세의 「주문 내역」만 비어 있습니다. 자세한 건 [docs/장한마진-대시보드-작업기록.md](docs/장한마진-대시보드-작업기록.md) 「5-1」.
- 계산 확인: `npx tsx --tsconfig tsconfig.app.json scripts/check-margin-calc.ts`
- **배포하지 않습니다.** 목데이터가 사내 판매 집계라 `yarn deploy`(gh-pages)로 `dist/`를 올리면 공개됩니다. `orders.json` 이 있는 상태로 빌드하면 매장명 · 주문번호도 `dist/` 에 들어갑니다.

## iframe 연동

부모 창(관리자 페이지)에서 이 모듈을 iframe으로 띄울 때 다음 규칙을 따릅니다.

- **인증 토큰**: 해시 쿼리로 전달합니다. 예) `/#/user-management?token=<JWT>`
  토큰은 `localStorage`의 `iframe_token`에 저장되고, axios 요청 시 `Authorization: Bearer <token>` 헤더로 사용됩니다.
  ([src/utils/token.ts](src/utils/token.ts), [src/libs/api.ts](src/libs/api.ts))
- **테마 변경**: 부모 창에서 `postMessage`로 전달합니다.
  ```js
  iframe.contentWindow.postMessage({ type: 'THEME_CHANGE', theme: 'dark' }, '*');
  ```
  `?parent_origin=<origin>` 쿼리가 있으면 해당 origin의 메시지만 허용하고,
  없으면 처음 `THEME_CHANGE`를 보낸 origin으로 고정됩니다.
  ([src/hooks/useParentOriginMessage.ts](src/hooks/useParentOriginMessage.ts))
- 개발 모드(`yarn dev`)에서는 iframe 외부에서 보기 편하도록 레이아웃에 64px 여백이 적용됩니다.

## 프로젝트 구조

```
src/
├── App.tsx               # QueryClient, 테마, 토큰 저장, 전역 Alert/Confirm/Spinner
├── index.tsx             # React DOM 렌더링
├── components/
│   ├── ui/               # shadcn/ui 기본 컴포넌트
│   └── modules/          # 복합 컴포넌트 (대시보드 카드, 그리드, 다이얼로그, 사용자 관리 폼 등)
├── constants/            # API 경로(api-path.ts), 필터·뱃지·툴팁 상수
├── hooks/                # 페이지별 데이터/폼 훅, 공통 훅(useAlert, useConfirm 등)
├── libs/                 # axios 인스턴스, 도메인별 API 함수, 테이블 포맷 유틸
├── pages/                # 라우트별 페이지
│   ├── purchaser-dashboard/   # 매입사 정산 (integrated / direct / consignment)
│   ├── dashboard/             # 통합매출 대시보드
│   ├── vegetable-purchase/    # 야채 매입
│   ├── user-management/       # 사용자 통합 관리
│   └── partial-refund/        # 부분 환불 등록
├── routes/               # BaseLayout
├── stores/               # zustand 스토어 (alert, confirm, spinner)
├── styles/               # 전역 스타일 (common.css, grid.css)
├── types/                # 타입 정의
└── utils/                # 공통 유틸, 토큰 처리
```

- 경로 별칭: `@/` → `src/`
- 그리드 페이지는 `config/grid-config.ts`(컬럼 정의)와 `config/structure.ts`(데이터 구조)로 설정을 분리합니다.

## 코드 스타일

- Prettier: 작은따옴표, 세미콜론, 들여쓰기 2칸, `printWidth` 100, Tailwind 클래스 자동 정렬
- ESLint: `typescript-eslint`, `react-hooks`, `react-refresh`
