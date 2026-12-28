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

/** 장한유통 PB 정산 — 본사가 가져가는 금액 */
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

/** 앱 수수료를 뗀 정산액 */
export function calcAppFee(sales: number, rate: number) {
  const fee = pct(sales, rate);
  return { fee, net: sales - fee };
}

/** 천 단위 콤마 */
export const won = (n: number) => n.toLocaleString('ko-KR');
