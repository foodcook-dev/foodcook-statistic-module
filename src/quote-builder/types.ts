// 견적서 프로토타입 타입 — 계산 규칙은 docs/estimate-ui.md, 화면 말은 config/labels.ts

/** 가격 설정(내부 값) */
export type PriceMode =
  | 'inherit'
  | 'fixed_price'
  | 'fixed_discount'
  | 'fixed_margin'
  | 'no_discount'
  | 'hidden';
/** 견적가 견적서 기본값 — 상품별 방식이 inherit 인 줄에 쓴다 */
export interface PriceDefault {
  mode: 'fixed_discount' | 'fixed_margin' | 'no_discount';
  value: number | null;
}

/** 물류수수료 · 장려금 정하는 방식 — inherit 는 견적서 기본값을 따른다 */
export type FeeMode = 'inherit' | 'rate' | 'amount' | 'none';

export interface FeeSetting {
  mode: FeeMode;
  /** rate 는 %, amount 는 원. inherit · none 은 null */
  value: number | null;
}

export type FeeKind = 'logistics' | 'incentive';

/** 계산 설정(관리자 전용) — D2 기준금액 · D5 원 단위 처리 */
export interface CalcSettings {
  basis: 'estimate' | 'purchase';
  rounding: 'ten' | 'one';
  /** 물류수수료 · 본사 장려금이 견적가 안에 이미 들어 있음(지금 ERP 견적서) — 최종 견적가 = 견적가.
   *  없거나 false 면 새 견적서처럼 견적가 위에 더한다 */
  feesIncluded?: boolean;
}

/** 견적서 한 줄(편집 대상) */
export interface QuoteLine {
  id: number;
  productId: number;
  name: string;
  category: string;
  company: string;
  /** 기본가 */
  listPrice: number;
  /** 실제 매입가 — 없으면 null */
  purchase: number | null;
  /** 계산서 매입가(백마진) — 실제와 다를 때만 */
  invoicePurchase: number | null;
  invoiceMemo: string;
  mode: PriceMode;
  /** fixed_price 원 · fixed_discount % · fixed_margin % · 나머지 null */
  value: number | null;
  logistics: FeeSetting;
  incentive: FeeSetting;
  /** 정산가 지정 상품(전용상품 본사 정산 · 손질비 포함 원가) — 없으면 null */
  costOverride: CostOverrideDraft | null;
  /** 목업 예시 줄 */
  synthetic?: boolean;
  /** 상품타입(기본 · 범용 · 전용) — 실데이터 견적서에만 있다. PB/NB 대조용 */
  productType?: ProductType;
}

/** 정산가 지정하기 — 규칙 원본은 settlement-guide/config/cost-overrides.ts. 마진은 purchase(실제 원가)로 계산한다 */
export interface CostOverrideDraft {
  /** 전용상품으로 본사 정산(본사 지급액 = 판매금액 − 본사에 보여 주는 매입가 − 판매금액 × 장한 마진%) */
  exclusive: boolean;
  /** 실제 원가 — erp ERP 매입가 그대로 · yield 원물값 + 손질비 ÷ 나온 개수 */
  how: 'erp' | 'yield';
  /** ERP 매입가 */
  erpCost: number | null;
  rawLabel: string;
  rawCost: number | null;
  processingCost: number | null;
  units: number | null;
  /** 본사에 보여 주는 매입가 — null 이면 실제 원가와 같음 */
  settle: number | null;
  memo: string;
}

/** 견적서 밖 주문 상품 — 가격은 못 고치고 물류수수료 · 장려금만 */
export interface ExtraLine {
  productId: number;
  name: string;
  category: string;
  listPrice: number;
  purchase: number | null;
  rulePrice: number;
  ruleLabel: string;
  avgPrice: number;
  monthlyQty: number;
  logistics: FeeSetting;
  incentive: FeeSetting;
}

/** 견적서 편집 내용 한 벌 — "현재 적용 중" 과 "작성 중(요청안)" 이 같은 모양이다 */
export interface QuoteDraft {
  estimateId: number;
  lines: QuoteLine[];
  extras: ExtraLine[];
  feeDefaults: Record<FeeKind, FeeSetting>;
  /** 견적가 기본값 — 예전에 저장한 작성본에는 없을 수 있다 */
  priceDefault?: PriceDefault;
  settings: CalcSettings;
}

export interface EstimateMeta {
  id: number;
  franchiseId: number;
  franchiseName: string;
  contractType: string;
  startDate: string;
  endDate: string;
  statusLabel: string;
  partners: string[];
  productCount: number;
  defaults: { integrated: number; pb: number; nb: number };
  categoryRules: { category: string; rate: number; partner: string; note: string }[];
}

export interface SalesInfo {
  qty: number;
  monthlyQty: number;
  orders: number;
  lastOrderAt: string | null;
  avgPrice: number;
}

export interface SalesData {
  label: string;
  days: number;
  stores: number;
  products: Record<string, SalesInfo>;
}

/* ───────── 계산 결과 ───────── */

export type IssueKind = 'quote' | 'logistics' | 'incentive';

export interface LineIssue {
  kind: IssueKind;
  level: 'error' | 'warn';
  /** 원본 문구(expected_totals 와 비교용) */
  code: string;
  /** 직원이 읽을 쉬운 문장 */
  text: string;
}

export interface FeeResult {
  amount: number | null;
  /** 실제로 쓴 설정(기본값을 따른 경우 기본값) */
  effective: FeeSetting;
  inherited: boolean;
  formula: string;
}

export interface LineResult {
  key: string;
  price: number | null;
  logistics: FeeResult;
  incentive: FeeResult;
  final: number | null;
  monthlyQty: number;
  lineTotal: number | null;
  marginRate: number | null;
  issues: LineIssue[];
  hasError: boolean;
  hidden: boolean;
}

export interface SetTotals {
  estimate: number;
  logistics: number;
  incentive: number;
  final: number;
  marginRate: number | null;
  included: number;
  noSales: number;
  excluded: number;
  hidden: number;
  share: number;
}

export interface QuoteCalc {
  lines: Record<string, LineResult>;
  extras: Record<string, LineResult>;
  totals: { quote: SetTotals; extra: SetTotals; all: SetTotals };
  errorCount: number;
  warnCount: number;
}

/* ───────── 결재 ───────── */

export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface ApprovalRequest {
  id: string;
  estimateId: number;
  franchiseName: string;
  requester: string;
  requestedAt: string;
  memo: string;
  status: ApprovalStatus;
  /** 요청 당시 적용 중이던 내용 */
  base: QuoteDraft;
  /** 요청안 */
  proposed: QuoteDraft;
  decidedAt?: string;
  decidedBy?: string;
  rejectReason?: string;
  /** 반려 때 "이 줄 고쳐 주세요" — 줄 id → 코멘트 */
  lineComments?: Record<string, string>;
}

export type Role = 'writer' | 'approver';

/* ───────── 실데이터 견적서 목록(cook-replay 엑셀 → mock/*.json) ───────── */

export type EstimateStatus =
  | '계약-적용중'
  | '계약-시작전'
  | '계약-기간만료'
  | '계약-종료일없음'
  | '견적중(미계약)'
  | '취소';
export type ProductType = '기본' | '범용' | '전용';

export interface EstimateSummary {
  /** 견적서ID */
  id: number;
  /** 프랜차이즈 */
  franchise: string;
  franchiseId: number;
  /** 계약서양식 */
  contractType: string;
  status: EstimateStatus;
  /** ISO */
  estimatedAt: string;
  /** YYYY-MM-DD */
  startDate: string | null;
  endDate: string | null;
  /** 최소주문금액 */
  minOrder: number;
  /** 견적상품수 */
  lineCount: number;
  /** 기본 · 범용 · 전용 상품수 */
  typeCounts: Record<ProductType, number>;
  /** 마진율지정상품수 */
  marginSetCount: number;
  /** 할인율지정상품수 */
  discountSetCount: number;
  hiddenCount: number;
  /** 할인제외상품수 */
  noDiscountCount: number;
  /** 평균할인율(%) */
  avgDiscountRate: number | null;
  /** 판매파트너 */
  partners: string[];
  /** 소속매장수(테스트제외) — 견적서가 아니라 프랜차이즈 기준 */
  storeCount: number;
}
