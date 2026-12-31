# CLAUDE.md

## 응답 언어

- **모든 답변은 한글로 작성한다.** (코드, 식별자, 커맨드, 에러 원문은 그대로 둔다)
- 코드 주석도 기존 코드와 같이 한글로 작성한다.

## 프로젝트 개요

푸드쿡 관리자(ERP / 대시보드)에 **iframe으로 삽입되는 정적 페이지 모듈**.
React 19 + TypeScript + Vite, `HashRouter`, TanStack Query + axios, zustand, Tailwind 4 + shadcn/ui, AG Grid / AG Charts.
기술 스택, 환경 변수, 라우트 목록, iframe 연동 규칙은 [README.md](README.md)를 참고한다.

- 패키지 매니저: **yarn** (`yarn dev`, `yarn build`, `yarn lint`)
- 경로 별칭: `@/` → `src/`
- 라우트 정의: `src/pages/Root.tsx` (모든 페이지는 `BaseLayout` 하위)
- 토큰: URL 해시 쿼리 `#/<경로>?token=<JWT>` → `localStorage.iframe_token` → axios `Authorization: Bearer`

## 페이지 추가 시 파일 배치 규칙

새 도메인 `<feature>`를 추가할 때 기존 페이지와 같은 계층을 따른다.

| 위치                                | 역할                                                                   |
| ----------------------------------- | ---------------------------------------------------------------------- |
| `src/pages/<feature>/index.tsx`     | 페이지 컴포넌트 (UI 조립)                                              |
| `src/pages/<feature>/config/`       | `grid-config.ts`(컬럼 정의), `structure.ts`(데이터 구조), 필터 필드 등 |
| `src/hooks/<feature>/use*.ts`       | 페이지 상태·데이터 조회·폼 로직                                        |
| `src/libs/<feature>-api.ts`         | API 호출 함수 (`src/libs/api.ts`의 axios 인스턴스 사용)                |
| `src/constants/api-path.ts`         | API 경로 상수                                                          |
| `src/types/<feature>.ts`            | 타입 정의                                                              |
| `src/components/modules/<feature>/` | 도메인 전용 복합 컴포넌트                                              |
| `src/components/ui/`                | shadcn/ui 기본 컴포넌트 (도메인 로직 넣지 않기)                        |

- 라우트는 `src/pages/Root.tsx`에 주석과 함께 추가하고, README의 페이지 표도 갱신한다.
- 공통 UI는 `components/modules`(SearchBar, LabeledInput, LabeledSelect, FormField, info-table, date-range-picker, excel-download-button 등)를 우선 재사용한다.
- 전역 피드백은 `useAlert` / `useConfirm` / spinner 스토어, 토스트는 `src/libs/toast-message.tsx`를 사용한다.
- API가 아직 없을 때는 더미데이터를 `src/pages/<feature>/config/` 또는 `src/constants/<feature>/`에 두고, 훅에서 반환하도록 해 나중에 API로 교체하기 쉽게 한다.

## 코드 스타일

- Prettier: 작은따옴표, 세미콜론, 들여쓰기 2칸, `printWidth` 100, Tailwind 클래스 자동 정렬
- ESLint: `typescript-eslint`, `react-hooks`, `react-refresh`
- 다크 모드 지원(부모 창 `THEME_CHANGE` 메시지) — 색상은 하드코딩보다 테마 토큰/`dark:` 클래스를 사용한다.

## 견적서 프로토타입 (`src/quote-builder/`) — 격리 규칙

- `quote.html` → `src/quote-builder/main.tsx` 로 따로 묶이는 진입점이다. 기존 `index.html` · `App.tsx` · `Root.tsx` · `common.css` · `theme-provider` 는 건드리지 않는다.
- 이 폴더는 위의 "페이지 추가 시 파일 배치 규칙" 대신 폴더 하나에 모은다: `api/`(목업 API) · `libs/`(calc · diff) · `hooks/` · `pages/` · `components/` · `config/labels.ts`(화면 용어).
- UI는 cook-ui(`@foodcook/ui`, `@foodcook/ui/hooks`, `@foodcook/ui/lib/*`만 import)로 만든다. 색 · 글자는 토큰 클래스만(`bg-surface` · `text-fg-muted` · `t-body-14`), hex · `dark:` · 임의 값 클래스 · Tailwind 기본 팔레트 금지. 테마는 `<html data-theme>`. props 는 `node_modules/@foodcook/ui/dist/*.d.ts` 를 읽고 쓴다.
- shadcn(`src/components/ui`)이나 기존 `components/modules` 를 이 폴더에서 가져오지 않는다(반대도 마찬가지).
- 예외: 원가 보정 · 간선 규칙은 `src/settlement-guide/config/cost-overrides.ts` · `trunk.ts` 와 `libs/pb-calc.ts` 의 **데이터 · 순수 함수만** 가져온다(규칙 원본 하나 — 장한 마진 대시보드와 같이 씀). 브랜드 정산 규칙 요약 `settlement-guide/libs/brand-rules.ts` 와 그것이 쓰는 config(`incentives` · `jangsung-pb` · `partners` · `product-class`)도 **데이터 · 순수 함수만** 가져온다(확인: `scripts/check-brand-rules.ts`).
- 화면 용어는 쉬운 말로(기본가 · 견적가 · 물류수수료 · 본사 장려금 · 최종 견적가 …) `config/labels.ts` 에 모은다.
- 화면 문구(설명 · 안내 · 토스트 · 오류)는 존댓말 `~합니다` 체로 쓴다(`~요` · `~다` 체 쓰지 않기). 확인 질문은 `~하시겠습니까?`.
- 마진 · 손해 판매는 실제 매입가로 계산하고, 계산서 매입가(백마진)는 표시 · 결재 비교용이다.
- 계산을 고치면 `npx tsx --tsconfig tsconfig.app.json scripts/check-quote-calc.ts` 로 기대값을 확인한다.
- 실데이터 mock JSON(`src/quote-builder/mock/`, `scripts/build-quote-mock.py` 로 생성)은 gitignore · 파일로 전달 · 없어도 뜬다(기존 목업으로 대체 + `REAL_DATA_MISSING`). 개발 서버에서만 읽고 프로덕션 빌드에는 안 들어간다(`--mode quote-real` 빌드는 배포 금지).

## 정산 백과사전 (`src/settlement-guide/`) — 격리 규칙

- `guide.html` → `src/settlement-guide/main.tsx` 로 따로 묶이는 진입점이다. 견적서 격리 규칙(cook-ui만 · 토큰 클래스만 · `~합니다` 체 · shadcn / `components/modules` / `quote-builder` 가져오지 않기)을 그대로 따른다.
- 폴더 구성: `config/`(정적 데이터 · `labels.ts` 화면 용어) · `libs/pb-calc.ts`(계산) · `hooks/` · `pages/` · `components/`.
- 내용 원본은 노션 「견적서 대시보드 정리」. 질문리스트와 내부 사정성 메모는 넣지 않고, 업무에 필요한 사실만 중립 표현으로 쓴다. 담당자 개인 이름은 "담당자"로 쓴다.
- 요율 · 예시를 고치면 `BASE_MONTH` 를 갱신하고 `npx tsx --tsconfig tsconfig.app.json scripts/check-guide-calc.ts` 로 확인한다.

## 장한 마진 대시보드 (`src/janghan-margin/`) — 격리 규칙

- `margin.html` → `src/janghan-margin/main.tsx` 로 따로 묶이는 진입점이다(라우트 `#/a` 시안 A · `#/b` 시안 B). 백과사전과 같은 격리 규칙을 따른다.
- 예외: 규칙 원본을 하나로 두기 위해 `src/settlement-guide/config/*` · `libs/pb-calc.ts` · `types.ts` 의 **데이터 · 순수 함수만** 가져온다(컴포넌트는 가져오지 않는다).
- 폴더 구성: `mock/`(v2.3 엑셀 집계 JSON) · `api/`(`types.ts` 계약 · `mock-api.ts` 목업 API — 계산 · 거르기 · 정렬 · 페이지를 서버처럼 처리, 실제 API 가 생기면 안만 바꾼다) · `config/`(`rules.ts` 요율 · `labels.ts` 화면 용어) · `libs/margin-calc.ts`(계산) · `hooks/`(TanStack Query — `queries.ts`, 품목 표 · 확인 목록은 무한 스크롤, 상품 상세 주문 내역은 페이지 넘김) · `components/` · `pages/`.
- 계산 기준은 `docs/장한마진-대시보드-기준.md`. 계산을 고치면 `npx tsx --tsconfig tsconfig.app.json scripts/check-margin-calc.ts` 로, 목업 API(거르기 · 정렬 · 페이지)를 고치면 `scripts/check-margin-api.ts` 로 확인한다.
- 새 용어 · 계산 줄은 쉬운 말로 쓰고 ⓘ 툴팁에 "무엇인지 + 실제 숫자 예시"를 붙인다(`components/TermLabel.tsx`, 문구는 `config/labels.ts` 의 `TERM`).
- 목데이터(`mock/rows.json` · `meta.json` · `orders.json`, 수수료 없는 매장 `others-rows.json` · `others-meta.json` · `others-orders.json`)는 용량이 크고 사내 판매 실데이터라 **전부 `.gitignore`** 로 올리지 않고 파일로 따로 전달한다. 없어도 빌드 · 화면이 떠야 한다(`import.meta.glob` 으로 읽고, 없으면 안내 배너). `rows.json` · `meta.json` 에는 매장명 · 주문번호를 넣지 않는다(간선 계산용 매장 id 는 넣는다). 이 진입점은 배포하지 않는다.
