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

| 위치 | 역할 |
| --- | --- |
| `src/pages/<feature>/index.tsx` | 페이지 컴포넌트 (UI 조립) |
| `src/pages/<feature>/config/` | `grid-config.ts`(컬럼 정의), `structure.ts`(데이터 구조), 필터 필드 등 |
| `src/hooks/<feature>/use*.ts` | 페이지 상태·데이터 조회·폼 로직 |
| `src/libs/<feature>-api.ts` | API 호출 함수 (`src/libs/api.ts`의 axios 인스턴스 사용) |
| `src/constants/api-path.ts` | API 경로 상수 |
| `src/types/<feature>.ts` | 타입 정의 |
| `src/components/modules/<feature>/` | 도메인 전용 복합 컴포넌트 |
| `src/components/ui/` | shadcn/ui 기본 컴포넌트 (도메인 로직 넣지 않기) |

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
- 화면 용어는 쉬운 말로(기본가 · 견적가 · 물류수수료 · 본사 장려금 · 최종 견적가 …) `config/labels.ts` 에 모은다.
- 화면 문구(설명 · 안내 · 토스트 · 오류)는 존댓말 `~합니다` 체로 쓴다(`~요` · `~다` 체 쓰지 않기). 확인 질문은 `~하시겠습니까?`.
- 마진 · 손해 판매는 실제 매입가로 계산하고, 계산서 매입가(백마진)는 표시 · 결재 비교용이다.
- 계산을 고치면 `npx tsx --tsconfig tsconfig.app.json scripts/check-quote-calc.ts` 로 기대값을 확인한다.

## 정산 백과사전 (`src/settlement-guide/`) — 격리 규칙

- `guide.html` → `src/settlement-guide/main.tsx` 로 따로 묶이는 진입점이다. 견적서 격리 규칙(cook-ui만 · 토큰 클래스만 · `~합니다` 체 · shadcn / `components/modules` / `quote-builder` 가져오지 않기)을 그대로 따른다.
- 폴더 구성: `config/`(정적 데이터 · `labels.ts` 화면 용어) · `libs/pb-calc.ts`(계산) · `hooks/` · `pages/` · `components/`.
- 내용 원본은 노션 「견적서 대시보드 정리」. 질문리스트와 내부 사정성 메모는 넣지 않고, 업무에 필요한 사실만 중립 표현으로 쓴다. 담당자 개인 이름은 "담당자"로 쓴다.
- 요율 · 예시를 고치면 `BASE_MONTH` 를 갱신하고 `npx tsx --tsconfig tsconfig.app.json scripts/check-guide-calc.ts` 로 확인한다.
