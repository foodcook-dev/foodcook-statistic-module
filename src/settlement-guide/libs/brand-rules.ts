// 브랜드 정산 규칙 요약 — 견적서 화면이 "이 브랜드에는 어떤 돈이 붙는지"를 보여 줄 때 쓴다.
// 데이터 · 순수 함수만(React 금지). 규칙 원본은 settlement-guide/config 한 곳:
//   물류수수료 partners.ts(LOGISTICS_RULES) · 매출장려금 incentives.ts · 정성유통 jangsung-pb.ts
//   · PB/NB 분류 예외 · NB 별도 요율 product-class.ts · 원가 보정(전용상품) cost-overrides.ts
// 확인: npx tsx --tsconfig tsconfig.app.json scripts/check-brand-rules.ts
import { COST_OVERRIDES } from '../config/cost-overrides';
import { INCENTIVE_PAY_DAY, INCENTIVES } from '../config/incentives';
import { JANGSUNG_BRANDS } from '../config/jangsung-pb';
import { LOGISTICS_RULES } from '../config/partners';
import { findProductClass, PRODUCT_CLASSES, productClassNotes } from '../config/product-class';
import type { FranchiseIncentive, JangsungBrand } from '../types';
import { calcPb, pct, won } from './pb-calc';

/** quote-builder/types.ts 의 ProductType 과 같은 값 — 백과사전이 견적서 폴더를 가져오지 않도록 여기서 다시 선언 */
export type ProductType = '기본' | '범용' | '전용';

export interface RuleItem {
  productNo: string;
  name: string;
  amount?: number;
  rate?: number;
}

export interface BrandRuleSummary {
  /** 백과사전에 적힌 브랜드 이름 */
  brand: string;
  logistics: null | {
    /** 어떤 상품에 붙는지 — 쉬운 말 한 줄 */
    target: string;
    /** 어디에 붙는지 */
    where: string;
    /** 상품별 금액(amount 원) 또는 요율(rate %) — 둘 다 없으면 별도 규칙(유니폼) */
    items: RuleItem[];
    notes: string[];
  };
  incentive: null | {
    /** 기본요율 % */
    baseRate: number;
    /** 매월 정산일 */
    payDay: number;
    /** 건당지급 */
    perUnit: RuleItem[];
    /** 요율지급 */
    ratePay: RuleItem[];
    /** 매출제외 */
    excluded: RuleItem[];
    notes: string[];
  };
  /** 정성유통 브랜드(장한이 본사에 바로 정산) */
  jangsung: null | {
    /** 장한 마진 % (판매가 기준) */
    pbMargin: number | null;
    /** NB 본사 지급 % */
    nbRate: number | null;
    /** 별도 요율(한다솥 생선 8% 등) */
    nbRateOverrides: RuleItem[];
    notes: string[];
  };
  /** guide.html 의 해시 경로 */
  guidePath: { logistics?: string; incentive?: string; jangsung?: string };
}

export type LineTagKind =
  | 'logistics'
  | 'incentive-base'
  | 'incentive-unit'
  | 'incentive-rate'
  | 'incentive-excluded'
  | 'jangsung-pb'
  | 'jangsung-nb';

export interface LineRuleTag {
  kind: LineTagKind;
  label: string;
  help: string;
  amount?: number;
  rate?: number;
}

/* ───────── 견적서 이름 → 백과사전 브랜드 ───────── */

/**
 * 견적서 id 로 정하는 브랜드 — 이름만으로는 알 수 없는 견적서
 * - 288 사계절실비식당: 안주일체 대표가 운영하는 프랜차이즈. 안주일체 전용상품만 안주일체 정산에 넣는다(jangsung-pb.ts 안주일체 notes)
 * - 320 정성유통 공통 견적서: 여러 정성유통 브랜드 매장이 같이 쓰는 견적서. 장한 마진 목데이터(12월)에서 이 견적서로
 *   주문한 매장은 민지슈퍼뿐이라 민지슈퍼로 둔다(물류수수료 · 매출장려금 없음). 다른 브랜드 매장이 쓰면 그 브랜드 규칙을 따른다
 */
export const QUOTE_BRAND: Record<number, string> = {
  288: '안주일체',
  320: '민지슈퍼',
};

/**
 * 견적서 프랜차이즈 이름 → 백과사전 브랜드. 위에서부터 처음 맞는 것.
 * exact: 이름이 같을 때 · prefix: 이름이 이것으로 시작할 때(지점 · 배송 방식 · 가맹/직영 표기가 붙은 견적서)
 * 표에 없으면 백과사전 이름과 똑같은지만 본다.
 */
export const BRAND_MATCH: { brand: string; exact?: string[]; prefix?: string[] }[] = [
  { brand: '4242 샌드위치', exact: ['4242샌드위치'] },
  { brand: '현풍 닭칼국수', prefix: ['현풍닭칼국수'] },
  { brand: '언양 닭칼국수', exact: ['언양닭칼국수'] },
  { brand: '최고 닭칼국수', exact: ['최고닭칼국수'] },
  { brand: '교동닭칼국수', prefix: ['교동닭칼국수'] },
  { brand: '프루쉬', prefix: ['프루쉬'] },
  { brand: '김치찜이최고야', prefix: ['김치찜이최고야'] },
  { brand: '수국칼', prefix: ['수국칼'] },
  { brand: '밥풀떼기', prefix: ['밥풀떼기'] },
  { brand: '박만석 돼지곰탕', prefix: ['박만석돼지곰탕', '박만석 돼지곰탕'] },
  { brand: '전에그집', exact: ['전에 그집'] },
  { brand: '조조룩스', exact: ['조조피자'] },
  { brand: '몽이두마리치킨', prefix: ['몽이치킨'] },
  { brand: '오늘해닭발', exact: ['오늘닭발해'] },
  { brand: '정성', exact: ['정성숯불두마리치킨'] },
];

/** 물류수수료 기준표(LOGISTICS_RULES)의 브랜드 이름 → 백과사전 브랜드 이름 */
const LOGISTICS_BRAND: Record<string, string> = { 박만석: '박만석 돼지곰탕' };

const INC = new Map<string, FranchiseIncentive>();
for (const f of INCENTIVES) for (const n of f.names) INC.set(n, f);
const JS = new Map<string, JangsungBrand>(JANGSUNG_BRANDS.map((b) => [b.name, b]));

type LogiItem = RuleItem & { uniform?: boolean };
const LOGI = new Map<string, LogiItem[]>();
for (const g of LOGISTICS_RULES)
  for (const i of g.items) {
    const brand = LOGISTICS_BRAND[i.brand] ?? i.brand;
    const list = LOGI.get(brand) ?? [];
    for (const productNo of i.productNos)
      list.push({
        productNo,
        name: i.name,
        ...('amount' in i ? { amount: i.amount } : {}),
        ...('rate' in i ? { rate: i.rate } : {}),
        ...(g.key === 'uniform' ? { uniform: true } : {}),
      });
    LOGI.set(brand, list);
  }

const KNOWN = new Set([...INC.keys(), ...JS.keys(), ...LOGI.keys()]);

/** 견적서 → 백과사전 브랜드 이름 — 못 찾으면 null */
export function matchBrand(franchise: string, quoteId: number): string | null {
  if (QUOTE_BRAND[quoteId]) return QUOTE_BRAND[quoteId];
  const name = franchise.trim();
  for (const m of BRAND_MATCH)
    if (m.exact?.includes(name) || m.prefix?.some((p) => name.startsWith(p))) return m.brand;
  return KNOWN.has(name) ? name : null;
}

/* ───────── 요약 ───────── */

const toItem = (i: { productNo?: string; name: string; amount?: number; rate?: number }) => ({
  productNo: i.productNo ?? '',
  name: i.name,
  ...(i.amount != null ? { amount: i.amount } : {}),
  ...(i.rate != null ? { rate: i.rate } : {}),
});

/** 견적서의 프랜차이즈 이름 · 견적서 id 로 그 브랜드 규칙을 찾는다. 없으면 null */
export function brandRulesForQuote(franchise: string, quoteId: number): BrandRuleSummary | null {
  const brand = matchBrand(franchise, quoteId);
  if (!brand) return null;
  const logi = LOGI.get(brand);
  const inc = INC.get(brand);
  const js = JS.get(brand);
  if (!logi && !inc && !js) return null;
  const direct = franchise.includes('직영');

  const logistics: BrandRuleSummary['logistics'] = logi
    ? {
        target: '이 브랜드 상품 중 아래 상품',
        where: '가맹점 주문만 · 직영점 제외',
        items: logi.map(toItem),
        notes: [
          '가맹점에서 팔릴 때마다 장한유통이 브랜드 본사에 드립니다. 직영점은 판매가가 더 낮아 물류수수료가 없습니다.',
          ...(logi.some((i) => i.uniform)
            ? [
                '유니폼은 판매액을 브랜드에 돌려주는 별도 규칙입니다(주문 건당 275원 · 택배비만 장한에 남습니다).',
              ]
            : []),
          ...(direct ? ['이 견적서는 직영점용이라 물류수수료가 붙지 않습니다.'] : []),
        ],
      }
    : null;

  const incentive: BrandRuleSummary['incentive'] = inc
    ? {
        baseRate: inc.baseRates[0]?.rate ?? 0,
        payDay: INCENTIVE_PAY_DAY,
        perUnit: inc.items.filter((i) => i.basis === 'per_unit').map(toItem),
        ratePay: inc.items.filter((i) => i.basis === 'rate').map(toItem),
        excluded: inc.items.filter((i) => i.basis === 'excluded').map(toItem),
        notes: [
          ...(inc.baseRates.length > 1
            ? [
                `기본요율이 견적서마다 다릅니다: ${inc.baseRates.map((b) => `${b.label ?? ''} ${b.rate}%`.trim()).join(' · ')}.`,
              ]
            : []),
          ...(inc.exception ? ['기본요율 대신 따로 관리하는 브랜드입니다.'] : []),
          ...inc.notes,
        ],
      }
    : null;

  const exceptions = PRODUCT_CLASSES.filter((c) => c.brand === brand);
  const sagyejeol = quoteId === 288 && brand === '안주일체';
  const jangsung: BrandRuleSummary['jangsung'] = js
    ? {
        pbMargin: js.pbMargin,
        // 사계절실비식당은 안주일체 전용상품만 함께 정산한다 — NB 는 없음
        nbRate: sagyejeol ? null : js.nbRate,
        nbRateOverrides: sagyejeol
          ? []
          : exceptions
              .filter((c) => c.nbRate != null)
              .map((c) => ({ productNo: String(c.productId), name: c.name, rate: c.nbRate })),
        notes: [
          ...(sagyejeol
            ? ['사계절실비식당 견적서의 안주일체 전용상품 금액만 안주일체 정산에 함께 넣습니다.']
            : []),
          ...productClassNotes(brand),
          ...js.notes,
        ],
      }
    : null;

  return {
    brand,
    logistics,
    incentive,
    jangsung,
    guidePath: {
      ...(logistics ? { logistics: '#/partners?p=janghan' } : {}),
      ...(inc ? { incentive: `#/incentive?id=${inc.id}` } : {}),
      ...(js ? { jangsung: `#/jangsung?brand=${js.id}` } : {}),
    },
  };
}

/* ───────── 줄 뱃지 ───────── */

const EX = 100_000;

/** 정성 PB 나누기 — 견적가 = 매입 + 장한 몫(견적가 × pbMargin%) + 본사 정산 */
export function jangsungPbSplit(
  price: number,
  cost: number,
  pbMargin: number,
): { cost: number; jangsung: number; hq: number } {
  const r = calcPb({ qty: 1, unitPrice: price, unitCost: cost, marginRate: pbMargin });
  return { cost: r.cost, jangsung: r.margin, hq: r.payout };
}

/** 정성유통 브랜드 상품이 PB 인지 NB 인지 — 분류 예외 → 원가 보정 전용상품 → ERP 전용 */
export function jangsungClassOf(brand: string, productId: number, productType?: ProductType) {
  const cls = findProductClass(productId, brand);
  if (cls) return { settleAs: cls.settleAs, nbRate: cls.nbRate, reason: cls.reason };
  const o = COST_OVERRIDES.find((x) => x.productId === productId && x.brand === brand);
  if (o?.exclusive) return { settleAs: 'PB' as const, nbRate: undefined, reason: o.memo };
  return {
    settleAs: productType === '전용' ? ('PB' as const) : ('NB' as const),
    nbRate: undefined,
    reason: '',
  };
}

/** 견적서 한 줄에 붙는 규칙 — 뱃지용 */
export function lineRuleTags(
  rules: BrandRuleSummary | null,
  productId: number,
  productType?: ProductType,
): LineRuleTag[] {
  if (!rules) return [];
  const tags: LineRuleTag[] = [];
  const no = String(productId);

  const logi = rules.logistics?.items.find((i) => i.productNo === no);
  if (logi) {
    if (logi.amount != null)
      tags.push({
        kind: 'logistics',
        label: `물류수수료 ${won(logi.amount)}원`,
        help: `가맹점에서 1개 팔릴 때마다 ${won(logi.amount)}원을 브랜드 본사에 드립니다. 직영점 주문에는 붙지 않습니다. 예) 가맹점 3개 → ${won(logi.amount * 3)}원`,
        amount: logi.amount,
      });
    else if (logi.rate != null)
      tags.push({
        kind: 'logistics',
        label: `물류수수료 ${logi.rate}%`,
        help: `가맹점 매출의 ${logi.rate}%를 브랜드 본사에 드립니다. 직영점 주문에는 붙지 않습니다. 예) ${won(EX)}원 → ${won(pct(EX, logi.rate))}원`,
        rate: logi.rate,
      });
    else
      tags.push({
        kind: 'logistics',
        label: '물류수수료 별도 규칙',
        help: '판매액을 브랜드에 돌려주는 상품입니다. 장한에는 주문 건당 275원(가상계좌 수수료)과 택배비만 남습니다.',
      });
  }

  // 물류수수료 상품이 매출장려금(건당)에도 있으면 같은 돈이라 물류수수료로 한 번만(장한 마진 대시보드와 같은 규칙)
  const inc = rules.incentive;
  if (inc && !logi) {
    const unit = inc.perUnit.find((i) => i.productNo === no);
    const rate = inc.ratePay.find((i) => i.productNo === no);
    const ex = inc.excluded.find((i) => i.productNo === no);
    if (ex)
      tags.push({
        kind: 'incentive-excluded',
        label: '장려금 제외',
        help: `매출장려금을 계산할 때 이 상품 매출은 뺍니다. 예) 이 상품을 ${won(EX)}원 팔아도 장려금은 0원입니다.`,
      });
    else if (unit?.amount != null)
      tags.push({
        kind: 'incentive-unit',
        label: `건당 ${won(unit.amount)}원`,
        help: `매출장려금을 기본요율 대신 1개당 ${won(unit.amount)}원으로 드립니다(매월 ${inc.payDay}일 정산). 예) 10개 → ${won(unit.amount * 10)}원`,
        amount: unit.amount,
      });
    else if (rate?.rate != null)
      tags.push({
        kind: 'incentive-rate',
        label: `장려금 ${rate.rate}%`,
        help: `이 상품은 기본요율(${inc.baseRate}%) 대신 매출의 ${rate.rate}%를 매출장려금으로 드립니다(매월 ${inc.payDay}일 정산). 예) ${won(EX)}원 → ${won(pct(EX, rate.rate))}원`,
        rate: rate.rate,
      });
    else if (inc.baseRate > 0)
      tags.push({
        kind: 'incentive-base',
        label: `장려금 ${inc.baseRate}%`,
        help: `매출의 ${inc.baseRate}%를 매월 ${inc.payDay}일 브랜드 본사에 매출장려금으로 드립니다(기본요율). 예) ${won(EX)}원 → ${won(pct(EX, inc.baseRate))}원`,
        rate: inc.baseRate,
      });
  }

  const js = rules.jangsung;
  if (js) {
    const c = jangsungClassOf(rules.brand, productId, productType);
    const why = c.reason ? ` ${c.reason}` : '';
    if (c.settleAs === 'PB' && js.pbMargin != null) {
      const s = jangsungPbSplit(10000, 7000, js.pbMargin);
      tags.push({
        kind: 'jangsung-pb',
        label: `PB 장한 ${js.pbMargin}%`,
        help: `전용(PB) 상품입니다. 견적가에서 매입가와 장한 몫(견적가 × ${js.pbMargin}%)을 뺀 나머지를 본사에 정산합니다. 예) 견적가 10,000원 · 매입 7,000원 → 장한 ${won(s.jangsung)}원 · 본사 ${won(s.hq)}원.${why}`,
        rate: js.pbMargin,
      });
    }
    const nb = c.nbRate ?? js.nbRate;
    if (c.settleAs === 'NB' && nb) {
      const special = c.nbRate != null && c.nbRate !== js.nbRate;
      tags.push({
        kind: 'jangsung-nb',
        label: `NB 본사 ${nb}%`,
        help: `범용(NB) 상품입니다. 매출의 ${nb}%를 본사에 드립니다${special ? `(별도 요율 · 브랜드 기본 ${js.nbRate ?? 0}%)` : ''}. 예) ${won(EX)}원 → ${won(pct(EX, nb))}원.${why}`,
        rate: nb,
      });
    }
  }
  return tags;
}
