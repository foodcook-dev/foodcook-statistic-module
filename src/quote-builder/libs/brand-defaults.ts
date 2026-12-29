// 백과사전 브랜드 정산 규칙 → 견적서 기본값 · 상품별 물류수수료 · 장려금
// 실데이터 엑셀에는 물류수수료 · 장려금 설정이 없어서, 견적서를 열 때 규칙으로 채워 "지금 기준"으로 보여 준다.
// 규칙 원본은 settlement-guide(brand-rules · config) — 여기서는 옮겨 담기만 한다.
import {
  jangsungClassOf,
  type BrandRuleSummary,
  type ProductType,
} from '@/settlement-guide/libs/brand-rules';
import type { FeeKind, FeeSetting } from '../types';

const INHERIT: FeeSetting = { mode: 'inherit', value: null };
const NONE: FeeSetting = { mode: 'none', value: null };
const rate = (v: number): FeeSetting => ({ mode: 'rate', value: v });
const amount = (v: number): FeeSetting => ({ mode: 'amount', value: v });

/** 이 견적서가 직영점용인지 — 물류수수료는 가맹점 주문에만 붙는다 */
export const isDirectQuote = (franchise: string) => franchise.includes('직영');

/** 견적서 기본값 — 물류수수료는 상품별로만 붙어 기본값은 없음, 장려금은 기본요율(정성 브랜드는 NB 본사 지급 %) */
export function feeDefaultsFromRules(rules: BrandRuleSummary | null): Record<FeeKind, FeeSetting> {
  const inc = rules?.incentive;
  const js = rules?.jangsung;
  const incentive =
    inc && inc.baseRate > 0 ? rate(inc.baseRate) : js?.nbRate ? rate(js.nbRate) : NONE;
  return { logistics: { ...NONE }, incentive };
}

/** 상품 한 줄의 물류수수료 · 장려금 — 규칙에 따로 적힌 상품만 값을 넣고, 나머지는 견적서 기본값을 따른다 */
export function lineFeesFromRules(
  rules: BrandRuleSummary | null,
  franchise: string,
  productId: number,
  productType?: ProductType,
): { logistics: FeeSetting; incentive: FeeSetting } {
  if (!rules) return { logistics: { ...INHERIT }, incentive: { ...INHERIT } };
  const no = String(productId);
  let logistics: FeeSetting = { ...INHERIT };
  let incentive: FeeSetting = { ...INHERIT };

  const logi = rules.logistics?.items.find((i) => i.productNo === no);
  if (logi && !isDirectQuote(franchise)) {
    if (logi.amount != null) logistics = amount(logi.amount);
    else if (logi.rate != null) logistics = rate(logi.rate);
  }

  const inc = rules.incentive;
  if (inc) {
    const unit = inc.perUnit.find((i) => i.productNo === no);
    const r = inc.ratePay.find((i) => i.productNo === no);
    if (inc.excluded.some((i) => i.productNo === no)) incentive = { ...NONE };
    // 물류수수료와 같은 돈이 건당 장려금에도 있으면(김치찜이최고야 삼겹) 물류수수료로 한 번만 — 마진 대시보드와 같은 규칙
    else if (unit?.amount != null) incentive = logi ? { ...NONE } : amount(unit.amount);
    else if (r?.rate != null) incentive = rate(r.rate);
  } else if (rules.jangsung) {
    // 정성 브랜드 — PB 는 「정성 정산 나누기」로 본사에 정산하므로 장려금 없음, NB 는 브랜드 % 또는 별도 요율
    const cls = jangsungClassOf(rules.brand, productId, productType);
    if (cls.settleAs === 'PB') incentive = { ...NONE };
    else {
      const over = rules.jangsung.nbRateOverrides.find((i) => i.productNo === no);
      if (over?.rate != null) incentive = rate(over.rate);
    }
  }
  return { logistics, incentive };
}
