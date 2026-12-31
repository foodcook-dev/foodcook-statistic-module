// 장한 마진 대시보드 타입 — 목데이터(mock/rows.json) 한 줄과 계산 결과

/** 매장 묶음 — fee 수수료 있는 매장(정산 대상 50개 견적서) · nofee 수수료 없는 매장(정산 대상 외) */
export type Segment = 'fee' | 'nofee';

/** 손님 유형 — fee 수수료 있는 매장 · contract 계약 프랜차이즈(정산 없음) · general 식자재쿡(기관 포함) · jangsung 정성유통 브랜드 · app_buyer 앱 매입 거래처(2곳) */
export type CustomerType = 'fee' | 'contract' | 'general' | 'jangsung' | 'app_buyer';

/**
 * 목데이터 한 줄 = 상품 × 견적서 × 가맹/직영 × 카드결제 (scripts/build-margin-mock.py)
 * 수수료 없는 매장 = 상품 × (견적서 · 특별단가 사업자 · 일반 식자재쿡) × 손님 유형 (scripts/build-margin-mock-others.py)
 */
export interface RawRow {
  /** 수수료 없는 매장 행만 — 행 key(`n:` 로 시작). 없으면 상품 · 견적서 · 가맹/직영 · 카드결제로 만든다 */
  rowKey?: string;
  /** 없으면 fee */
  segment?: Segment;
  /** 없으면 fee */
  customerType?: CustomerType;
  /** 1개당 기준 판매가의 출처 — 특별단가 · 기본가 · 카테고리 할인 · 파트너 할인 등(수수료 없는 매장만) */
  priceSource?: string | null;
  /** 특별단가 사업자 id — 사업자별 특별단가 줄만 */
  specialBusinessId?: number | null;
  /** 정산 규칙을 브랜드 대신 이 이름으로 찾는다 — 정성유통 공통 견적서처럼 견적서 하나를 여러 프랜차이즈가 같이 쓸 때 */
  settleQuoteBrand?: string | null;
  /** 12월 주문 앱별 판매금액 — 브랜드쿡 · 식자재쿡 */
  app30?: Record<string, number>;
  productId: number;
  name: string;
  /** ERP 브랜드 표기 — 백과사전 브랜드명과 같게 맞춰 둔 값 */
  brand: string;
  quoteId: number;
  quoteName: string;
  storeType: 'franchise' | 'direct' | 'unknown';
  /** 카드결제 가능 매장(밥풀떼기 기본요율 1.3%) */
  cardPayment: boolean;
  partnerId: number | null;
  partnerName: string | null;
  taxType: 'taxable' | 'exempt';
  /** ERP 상품 타입 — 기본 · 범용 · 전용 */
  productType: string;
  /** 지금 견적서에 있는 상품인지 — 아니면 견적서에 없는 상품 */
  inQuote: boolean;
  /** 지금 견적서 판매가(부가세 포함) — 견적서에 없으면 null */
  salePrice: number | null;
  /** 12월 평균 판매단가 */
  avgPrice30: number | null;
  priceSetting: string | null;
  /** 현재 매입가(부가세 포함) — 없으면 null */
  unitCost: number | null;
  /** standard 기준 · latest 최근 · order_avg 견적서에 없는 상품 — 주문 시점 실제 매입가 · bundle 낱개 × 묶음수량 · veg_estimate 야채 12월 평균 판매가 × 85% · none */
  costSource: string;
  /** 묶음상품 — 매입가를 낱개 매입가 × 묶음수량으로 다시 계산했다 */
  bundle: {
    cost: number;
    units: number;
    individualId: number;
    individualCost: number;
    /** ERP 에 묶음상품 자체로 들어 있던 매입가(틀리거나 비어 있다) */
    ownCost: number | null;
  } | null;
  validFrom: string | null;
  /** 7일 · 12월 — q 수량 · s 판매금액 · r 환불 · c 매입금액 · nc 매입가 모르는 수량 · fb 주문할 때 매입가 기록이 없어 지금 매입가로 계산한 수량 · es 야채 — 판매가 × 85% 로 매입가를 추정한 수량 */
  q7: number;
  s7: number;
  r7: number;
  c7: number;
  nc7: number;
  fb7: number;
  es7: number;
  q30: number;
  s30: number;
  r30: number;
  c30: number;
  nc30: number;
  fb30: number;
  es30: number;
  /** 간선(12호차) 판매분 — 장한 · 장한 야채 상품만. 간선 판매가 없으면 null */
  tr7: TrunkPart | null;
  tr30: TrunkPart | null;
}

/** 한 행의 간선 판매분 — scripts/build-margin-mock.py 가 배송일마다 나눠 미리 계산 */
export interface TrunkPart {
  /** 이 행 간선 매출 × 한 달 간선 횟수 ÷ 한 달 간선 매출 — 간선 1번 비용에 곱하면 트럭비(= 간선 매출 × 트럭비 %) */
  share: number;
  qty: number;
  /** 매장 id → 간선 매출 — 간선업체 % 를 곱한다 */
  sales: Record<string, number>;
}

export interface MarginMeta {
  baseDate: string;
  period7: [string, string];
  period30: [string, string];
  dumpedAt: string;
  source: string;
  sourceLines: { sale: number; refund: number; quoteRows: number };
  totals: { sales30: number; qty30: number; refund30: number; sales7: number; refund7: number };
  /** 간선이 나간 날마다 매장 id → 간선 매출(장한 · 장한 야채) */
  trunk: { days: { date: string; sales: Record<string, number> }[] };
}

/** 정산 종류 — 물류수수료(A) · 프랜차이즈 매출장려금(B) · 정성유통 PB 정산(C) */
export type Group = 'logistics' | 'incentive' | 'jangsung';

/** 장한 몫에서 빠지는 돈 */
export interface Deductions {
  /** 식자재쿡 앱 사용료 6.6% */
  app: number;
  /** 물류수수료 — 가맹점만 */
  logistics: number;
  /** 프랜차이즈 본사 지급액(PB · NB) — 백과사전 "본사 지급액" */
  hq: number;
  /** 정성유통 장려금 2%(부가세 제외) */
  salesIncentive: number;
  /** 간선비 — 기간 합계에만(1개당에는 0) */
  trunk: number;
}

/** 계산 내역 한 줄 — 드로어 영수증 · 툴팁 */
export interface Basis {
  /** incentive — 매출장려금은 식자재쿡이 내는 돈이라 빼지 않고 계산 내역에만 보인다 */
  key: keyof Deductions | 'incentive';
  text: string;
}

export type Flag =
  | 'cost_missing'
  | 'zero_price'
  | 'special'
  | 'loss'
  | 'not_in_quote'
  | 'non_janghan'
  | 'cost_fallback'
  | 'cost_estimate'
  | 'bundle'
  | 'cost_override'
  | 'cost_input'
  | 'trunk'
  | 'trunk_pending'
  | 'app_buyer'
  | 'special_price';

/** 1개당 — 현재 판매가 기준 */
export interface UnitResult {
  price: number;
  priceSource: 'quote' | 'avg';
  deductions: Deductions;
  /** 장한 몫 = 판매가 − 공제 */
  share: number;
  cost: number | null;
  /** 개당 마진 = 장한 몫 − 매입가 */
  margin: number | null;
  /** 마진율 = 개당 마진 ÷ 판매가 */
  marginRate: number | null;
}

/** 기간 합계 — 실제 판매금액 기준 */
export interface PeriodResult {
  qty: number;
  sales: number;
  refund: number;
  /** 순매출 = 판매 − 환불 */
  net: number;
  deductions: Deductions;
  /** 매입금액 — 모르면 null */
  cost: number | null;
  /** 장한 순마진 — 매입을 모르면 null */
  margin: number | null;
}

export interface MarginRow extends RawRow {
  key: string;
  groups: Group[];
  /** 정성유통 브랜드 — 상품 타입 '전용' = PB 로 추정 */
  pbType: 'PB' | 'NB' | null;
  unit: UnitResult;
  p7: PeriodResult;
  p30: PeriodResult;
  basis: Basis[];
  /** 원가 보정 상품 — settlement-guide/config/cost-overrides.ts */
  override: {
    memo: string;
    exclusive: boolean;
    /** 실제 원가(마진 계산) — 모르면 null */
    actual: number | null;
    /** 본사에 보여 주는 매입가(본사 지급액 계산) — 모르면 null */
    settle: number | null;
    /** ERP 매입가 */
    erp: number | null;
    how: 'erp' | 'yield' | 'fixed';
    yieldInput: {
      rawCost: number | null;
      processingCost: number | null;
      units: number | null;
      rawLabel: string;
    } | null;
  } | null;
  /** 12월 간선비 내역 — 간선 판매가 없으면 null */
  trunk30: {
    fixed: number;
    regional: number;
    total: number;
    qty: number;
    sales: number;
    stores: number;
    perUnit: number | null;
  } | null;
  flags: Flag[];
  /** 합계에 넣는지 — 장한 상품 · 매입가 있음 · 별도 규칙 아님 */
  counted: boolean;
}

/** 주문 한 줄 — mock/orders.json(git 에 올리지 않는 실데이터, scripts/build-margin-mock.py) */
export interface OrderLine {
  /** sale 판매 줄 · refund 부분환불 줄 */
  type: 'sale' | 'refund';
  /** 줄 id — 판매 s+주문 상품 줄 id · 환불 r+부분환불 id */
  id: string;
  /** 주문일 */
  date: string;
  /** 부분환불일 — refund 줄만 */
  refundDate: string | null;
  /** 고객주문번호(26자리 숫자) — 없거나 가려진 줄은 null */
  orderNo: string | null;
  /** 주문한 앱 — 브랜드쿡 · 식자재쿡 */
  app: string;
  storeId: number;
  storeName: string;
  qty: number;
  /** 판매단가(부가세 포함) */
  unitPrice: number | null;
  /** 판매금액 = 판매단가 × 수량 — refund 줄은 0 */
  sales: number;
  refundQty: number;
  refund: number;
  /** 매입단가 — 주문 시점(없으면 현재), 묶음상품은 낱개 × 묶음수량, 야채는 주문 시점이 없으면 판매단가 × 85%(기록 없는 상품은 null) */
  unitCost: number | null;
  /** 배송일 · 담당기사(호차) · 간선(12호차) 여부 */
  deliveryDate: string | null;
  driver: string | null;
  trunk: boolean;
}

export interface OrdersFile {
  baseDate: string;
  source: string;
  /** 화면 행 key(상품-견적서-가맹/직영-카드결제) → 최근 주문부터 */
  orders: Record<string, OrderLine[]>;
}
