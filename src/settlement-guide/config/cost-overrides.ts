// 원가 보정 — ERP 매입가와 실제 원가 · 본사에 보여 주는 매입가가 다른 상품(상품 × 견적서)
// 견적서 · 장한 마진 대시보드가 같이 읽는다(규칙 원본은 여기 하나). 계산은 libs/pb-calc.ts 의 overrideCost

/** 실제 원가 — erp 그대로 · yield 원물값과 손질비를 나온 개수로 나눔 · fixed 직접 입력 */
export type ActualCost =
  | { kind: 'erp' }
  | {
      kind: 'yield';
      /** 원물 매입가(한 번 살 때) */
      rawCost: number | null;
      /** 손질비(한 번 맡길 때) */
      processingCost: number | null;
      /** 손질 후 나온 개수(봉) */
      units: number | null;
      /** 원물 설명 — 예: 20kg */
      rawLabel: string;
    }
  | { kind: 'fixed'; value: number };

/** 본사에 보여 주는 매입가 — actual 실제 원가 그대로 · fixed 따로 정한 값 */
export type SettleCost = { kind: 'actual' } | { kind: 'fixed'; value: number };

export interface CostOverride {
  productId: number;
  /** 이 견적서들에서만 적용 */
  quoteIds: number[];
  brand: string;
  /** ERP 상품 타입과 상관없이 전용상품(PB 공식)으로 정산한다 */
  exclusive: boolean;
  actual: ActualCost;
  settle: SettleCost;
  /** 왜 다른지 — 화면 툴팁에 그대로 보인다 */
  memo: string;
}

export const COST_OVERRIDES: CostOverride[] = [
  {
    productId: 10034,
    // 288 사계절실비식당 양정점 — 안주일체 대표가 운영하는 매장이라 안주일체 전용상품을 안주일체 정산에 함께 넣는다
    quoteIds: [277, 288],
    brand: '안주일체',
    exclusive: true,
    actual: { kind: 'erp' },
    settle: { kind: 'fixed', value: 36000 },
    memo: '실제 매입가 · 계산서는 30,000원이지만 안주일체 본사 정산에는 36,000원으로 보여 줍니다.',
  },
  {
    productId: 10151,
    quoteIds: [277],
    brand: '안주일체',
    exclusive: true,
    // 값을 받으면 채운다 — 비어 있으면 "원가 입력 필요"로 합계에서 뺀다
    actual: { kind: 'yield', rawCost: null, processingCost: null, units: null, rawLabel: '20kg' },
    settle: { kind: 'actual' },
    memo: '오징어 20kg 을 사서 손질 업체에 맡기면 10미 봉으로 돌아옵니다. ERP 에는 오징어값만 잡혀 손질비가 빠져 있어, 손질비까지 합친 실제 원가로 계산합니다.',
  },
  {
    productId: 10019,
    quoteIds: [288],
    brand: '안주일체',
    exclusive: true,
    actual: { kind: 'erp' },
    settle: { kind: 'actual' },
    memo: '사계절실비식당 양정점 견적서에는 기본 상품으로 들어 있지만 안주일체 전용상품이라 안주일체 정산 때 함께 정산합니다.',
  },
];

export const findOverride = (productId: number, quoteId: number) =>
  COST_OVERRIDES.find((o) => o.productId === productId && o.quoteIds.includes(quoteId)) ?? null;
