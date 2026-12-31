// 정산 계산 — 화면 예시 · 계산기 · scripts/check-guide-calc.ts 가 같이 쓴다

/** % 곱셈을 원 단위로 반올림 — 소수 오차를 줄이려고 %를 정수처럼 나눈다 */
export const pct = (amount: number, rate: number) => Math.round((amount * rate) / 100);

export interface PbResult {
  /** 총 판매금액 = 판매단가 × 수량 */
  sales: number;
  /** 매입원가 = 매입단가 × 수량 */
  cost: number;
  /** 판매이익 = 판매금액 − 매입원가 */
  profit: number;
  /** 장한유통 마진 = 판매금액 × 마진율(원 단위 반올림) */
  margin: number;
  /** 본사 지급액 = 판매금액 − 매입원가 − 장한유통 마진 */
  payout: number;
}

/** 정성유통 브랜드 정산 — 본사가 가져가는 금액 */
export function calcPb(input: {
  qty: number;
  unitPrice: number;
  unitCost: number;
  marginRate: number;
}): PbResult {
  const sales = input.unitPrice * input.qty;
  const cost = input.unitCost * input.qty;
  const margin = pct(sales, input.marginRate);
  return { sales, cost, profit: sales - cost, margin, payout: sales - cost - margin };
}

/** 부가세를 뺀 금액 — 과세는 ÷ 1.1, 면세는 그대로(반올림하지 않는다) */
export const withoutVat = (amount: number, taxable: boolean) => (taxable ? amount / 1.1 : amount);

/** 정성유통 장려금 — 부가세를 뺀 판매금액 × %(원 단위 반올림). 장한유통이 낸다. 장한 마진 대시보드와 같은 식 */
export const calcJangsungIncentive = (sales: number, taxable: boolean, rate: number) =>
  pct(withoutVat(sales, taxable), rate);

/** 앱 수수료를 뗀 정산액 */
export function calcAppFee(sales: number, rate: number) {
  const fee = pct(sales, rate);
  return { fee, net: sales - fee };
}

/** 천 단위 콤마 */
export const won = (n: number) => n.toLocaleString('ko-KR');

/**
 * 원가 보정 — 실제 원가(마진 계산) · 본사에 보여 주는 매입가(PB 본사 지급액 계산)
 * 실제 원가를 아직 모르면(수율 값이 비었거나 ERP 매입가도 없음) actual · settle 이 null
 */
export function overrideCost(
  o: {
    actual:
      | { kind: 'erp' }
      | { kind: 'fixed'; value: number }
      | {
          kind: 'yield';
          rawCost: number | null;
          processingCost: number | null;
          units: number | null;
        };
    settle: { kind: 'actual' } | { kind: 'fixed'; value: number };
  },
  erpCost: number | null,
): { actual: number | null; settle: number | null } {
  let actual: number | null = null;
  if (o.actual.kind === 'erp') actual = erpCost;
  if (o.actual.kind === 'fixed') actual = o.actual.value;
  if (o.actual.kind === 'yield') actual = yieldCost(o.actual);
  const settle = o.settle.kind === 'fixed' ? o.settle.value : actual;
  return { actual, settle };
}

/** 1개 원가 = (원물 매입가 + 손질비) ÷ 나온 개수 — 하나라도 비면 null */
export function yieldCost(y: {
  rawCost: number | null;
  processingCost: number | null;
  units: number | null;
}) {
  if (y.rawCost == null || y.processingCost == null || !y.units) return null;
  return Math.round((y.rawCost + y.processingCost) / y.units);
}

/**
 * 간선비 — 트럭비(1번 비용 × share) + 간선업체 %(매장별 매출 × %)
 * share = 이 상품 간선 매출 × 한 달 간선 횟수 ÷ 한 달 간선 매출 — 결국 "간선 매출 × 트럭비 %" 와 같다
 */
export function calcTrunk(input: {
  tripCost: number;
  share: number;
  sales: { amount: number; rate: number }[];
}) {
  const fixed = Math.round(input.tripCost * input.share);
  const regional = input.sales.reduce((s, x) => s + pct(x.amount, x.rate), 0);
  return { fixed, regional, total: fixed + regional };
}

/**
 * 간선 트럭비 % — 한 달 트럭비(1번 비용 × 횟수)를 한 달 간선 매출로 나눈 값.
 * 예) 495,000원 × 15번 = 7,425,000원 ÷ 간선 매출 127,611,380원 = 5.8%
 */
export function truckRate(input: { tripCost: number; trips: number; sales: number }) {
  return input.sales ? ((input.tripCost * input.trips) / input.sales) * 100 : 0;
}
