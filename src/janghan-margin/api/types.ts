// 장한 마진 목업 API 계약 — 서버(api/mock-api.ts)와 화면(hooks/queries.ts)이 같이 본다.
// 실제 API 가 생기면 이 모양 그대로 응답을 맞추고 mock-api.ts 의 안만 바꾼다.
// 계산(공제 · 마진 · 합계)은 모두 서버 쪽에서 끝내 보낸다. 화면은 받은 값을 그리기만 한다.
import type { Totals } from '../libs/margin-calc';
import type { CustomerType, Flag, Group, MarginMeta, MarginRow, OrderLine } from '../types';

// ── 요청 ────────────────────────────────────────────────────

/** 위 필터 카드 — 요약 · 표 · 확인 목록에 같이 걸린다 */
export interface MarginQuery {
  /** 매장 묶음 — fee 수수료 있는 매장 · nofee 수수료 없는 매장 · all 둘을 합친 값 */
  segment: 'fee' | 'nofee' | 'all';
  /** 손님 유형 — segment 가 fee 면 늘 'all' */
  customer: 'all' | CustomerType;
  group: 'all' | Group;
  brand: string;
  /** 상품명(공백 무시 부분 일치) 또는 상품번호(완전 일치) */
  q: string;
}

/** 품목별 마진 표 — 위 필터 + 표 보기 옵션 · 정렬 · 표시(뱃지) 거르기 */
export interface ProductQuery extends MarginQuery {
  /** true 면 브랜드 × 상품으로 묶는다(false 면 견적서 · 가맹/직영 · 카드결제 · 손님 유형별 한 줄) */
  byProduct: boolean;
  /** 합계에서 빠진 상품(장한 외 제외)도 */
  showExcluded: boolean;
  /** 장한 외 파트너사 상품도 */
  includeNonJanghan: boolean;
  /** DataTable sort 값 그대로 — 'margin30' 오름차순 · '-margin30' 내림차순. 키는 PRODUCT_SORT_KEYS */
  sort: string;
  /** 표시(뱃지) 거르기 — 비어 있으면 거르지 않는다. 숨김 표시(HIDDEN_FLAGS)는 거르기에도 쓰지 않는다 */
  flags: Flag[];
  flagMode: 'any' | 'none';
}

export const PRODUCT_SORT_KEYS = [
  'price',
  'minus',
  'share',
  'cost',
  'unitMargin',
  'rate',
  'q7',
  'q30',
  'margin7',
  'margin30',
] as const;

/** 표시 칸에 안 그리는 표시 — 거르기 · 개수에서도 뺀다 */
export const HIDDEN_FLAGS: Flag[] = ['cost_fallback', 'bundle'];

/** 확인 목록 종류 */
export type CheckKind = 'cost' | 'input' | 'loss' | 'special' | 'non';

/** 주문 내역 — 상품 상세 드로어 */
export interface OrderQuery {
  /** 상세에 열린 상품의 행 key 들(ViewRow.rows[].key) */
  rowKeys: string[];
  /** 매장명 · 주문번호(공백 무시 부분 일치) */
  q: string;
  /** 'all' 또는 앱 이름(브랜드쿡 · 식자재쿡) */
  app: string;
}

/** 무한 스크롤 — cursor 는 0 부터 시작하는 줄 번호(offset). 다음 페이지가 없으면 nextCursor = null */
export interface PageParams {
  cursor: number;
  limit: number;
}

export interface Page<T> {
  items: T[];
  nextCursor: number | null;
  /** 거른 뒤 전체 줄 수 */
  total: number;
}

// ── 응답 ────────────────────────────────────────────────────

/** 표 한 줄 — 상품 하나로 묶었거나(byProduct) 견적서별 한 줄 */
export interface ViewRow {
  key: string;
  productId: number;
  name: string;
  brand: string;
  /** 견적서 이름 또는 "견적서 N개" */
  where: string;
  rows: MarginRow[];
  /** 1개당 — 묶었으면 판매량이 가장 많은 줄 기준 */
  main: MarginRow;
  q7: number;
  q30: number;
  net30: number;
  margin7: number | null;
  margin30: number | null;
  flags: Flag[];
}

/** 확인 목록 한 줄 — 상품 하나로 묶는다(브랜드가 여러 개면 모두) */
export interface CheckRow {
  key: string;
  productId: number;
  name: string;
  brands: string[];
  partner: string;
  q30: number;
  net30: number;
  unitMargin: number | null;
  margin30: number | null;
  rows: MarginRow[];
  /** 누르면 여는 상품 상세 — key 는 `check|${kind}|${productId}`, brand 는 brands 를 ' · ' 로 이은 값 */
  view: ViewRow;
}

export interface BrandSummary {
  brand: string;
  groups: Group[];
  totals: Totals;
  loss: number;
  excluded: number;
}

/** 묶음 비교 카드 한 줄 */
export interface SegmentSummary {
  /** fee · nofee · contract · general · jangsung · app_buyer · all */
  id: string;
  label: string;
  /** 들여 쓴 하위 줄(손님 유형) */
  sub: boolean;
  totals: Totals;
  /** 12월 판매금액 중 식자재쿡 앱 주문 비중 % — 모르면 null */
  sikjajaeShare: number | null;
  /** 합계에서 빠진 줄 수 */
  excluded: number;
}

/** GET meta — 처음 한 번. 필터와 상관없다 */
export interface MetaResponse {
  /** rows.json · meta.json 이 없으면 true — 화면은 안내 배너만 */
  missing: boolean;
  /** others-*.json 이 있는지 — 없으면 매장 묶음 고르기를 숨긴다 */
  othersReady: boolean;
  /** 주문 내역 파일(orders.json)이 있는지 */
  ordersReady: boolean;
  /** 수수료 있는 매장 meta 에 간선 날을 두 묶음 합친 값으로 바꾼 것 */
  meta: MarginMeta | null;
  feeMeta: MarginMeta | null;
  othersMeta: MarginMeta | null;
  /** 묶음 비교 — 필터와 상관없이 전체 */
  segments: SegmentSummary[];
  /** 브랜드마다 해당하는 정산 종류 */
  brandGroups: Record<string, Group[]>;
  /** 간선 매장 id → 브랜드 · 매장 묶음 · 손님 유형 */
  trunkStores: Record<number, { brand: string; segment: string; customer: string }>;
  /** 간선 매장 id → 매장 이름 — orders.json 이 없으면 빈 객체 */
  storeNames: Record<number, string>;
}

/** GET summary?{MarginQuery} — 요약 타일 · 워터폴 · 브랜드별 · 확인 목록 개수 */
export interface SummaryResponse {
  t30: Totals;
  t7: Totals;
  brands: BrandSummary[];
  /** 브랜드 고르기 목록 — 정산 종류 · 매장 묶음 · 손님 유형에 맞는 브랜드만(가나다순) */
  brandOptions: string[];
  /** 확인 목록 종류마다 상품 수(상품 하나로 묶은 수) */
  checkCounts: Record<CheckKind, number>;
  /** 장한 외 판매 12월 순매출 합계 */
  nonJanghanNet: number;
  scopedCount: number;
  countedCount: number;
}

/** GET products?{ProductQuery}&cursor&limit */
export interface ProductPage extends Page<ViewRow> {
  /** 정렬 · 거르기 전 줄 수 — "N개 중 M개" */
  unfilteredTotal: number;
  /** 표시 거르기 목록 — 거르기 전 표에 있는 표시와 상품 수(많은 순, 숨김 표시 빼고) */
  flagOptions: { flag: Flag; count: number }[];
}

/** GET checks/{kind}?{MarginQuery}&cursor&limit — 정렬: loss 는 12월 순마진 오름차순, 나머지는 12월 순매출 내림차순 */
export type CheckPage = Page<CheckRow>;

/** GET orders?{OrderQuery}&cursor&limit — 최근 주문부터(환불은 환불일 기준) */
export interface OrderPage extends Page<OrderLine> {
  /** orders.json 이 없으면 true */
  missing: boolean;
  /** 이 상품의 전체 주문에 있는 앱 이름(검색 · 앱 거르기와 상관없이, 가나다순) */
  appNames: string[];
  /** 검색만 건 기준 앱별 주문 건수(주문번호 기준 중복 제거 — 없으면 매장명|주문일) */
  searchedAppOrders: Record<string, number>;
  /** 검색 · 앱을 건 기준 앱별 주문 건수 */
  appOrders: Record<string, number>;
  /** 검색 · 앱을 건 기준 판매 − 환불 합계 */
  net: number;
}
