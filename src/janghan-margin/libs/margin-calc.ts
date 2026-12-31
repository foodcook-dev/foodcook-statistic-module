// 장한 마진 계산 — 화면 · scripts/check-margin-calc.ts 가 같이 쓴다
// 규칙 원본은 정산 백과사전 config(데이터만 가져온다). 기준은 docs/장한마진-대시보드-기준.md
import { INCENTIVES } from '@/settlement-guide/config/incentives';
import { JANGSUNG_BRANDS } from '@/settlement-guide/config/jangsung-pb';
import { findOverride, type CostOverride } from '@/settlement-guide/config/cost-overrides';
import { LOGISTICS_RULES } from '@/settlement-guide/config/partners';
import { findProductClass, type ProductClass } from '@/settlement-guide/config/product-class';
import { TRUNK_TRIP_COST, trunkPending, trunkRate } from '@/settlement-guide/config/trunk';
import {
  calcJangsungIncentive,
  calcTrunk,
  overrideCost,
  pct,
  won,
} from '@/settlement-guide/libs/pb-calc';
import type { FranchiseIncentive, JangsungBrand } from '@/settlement-guide/types';
import {
  APP_FEE_RATE,
  JANGHAN_PARTNER_IDS,
  LOGISTICS_BRAND_ALIAS,
  SALES_INCENTIVE_RATE,
} from '../config/rules';
import type {
  Basis,
  Deductions,
  Flag,
  Group,
  MarginMeta,
  MarginRow,
  PeriodResult,
  RawRow,
  TrunkPart,
  UnitResult,
} from '../types';

// ── 규칙 찾기 ────────────────────────────────────────────────

type LogiRule =
  | { kind: 'per_unit'; amount: number; name: string }
  | { kind: 'rate'; rate: number; name: string }
  | { kind: 'uniform'; name: string };

/** `${ERP 브랜드}|${상품 id}` → 물류수수료 기준 */
const LOGI = new Map<string, LogiRule>();
const LOGI_BRANDS = new Set<string>();
for (const g of LOGISTICS_RULES) {
  for (const i of g.items) {
    const brand = LOGISTICS_BRAND_ALIAS[i.brand] ?? i.brand;
    LOGI_BRANDS.add(brand);
    const rule: LogiRule =
      'amount' in i
        ? { kind: 'per_unit', amount: i.amount, name: i.name }
        : 'rate' in i
          ? { kind: 'rate', rate: i.rate, name: i.name }
          : { kind: 'uniform', name: i.name };
    for (const no of 'productNos' in i ? i.productNos : []) LOGI.set(`${brand}|${no}`, rule);
  }
}

/** ERP 브랜드 → 매출장려금 기준(교동 등 5곳은 한 기준을 같이 쓴다) */
const INC = new Map<string, FranchiseIncentive>();
for (const f of INCENTIVES) for (const n of f.names) INC.set(n, f);

/** ERP 브랜드 → 정성유통 PB 정산 기준 */
const JS = new Map<string, JangsungBrand>(JANGSUNG_BRANDS.map((b) => [b.name, b]));

type IncRule =
  | { kind: 'per_unit'; amount: number }
  | { kind: 'rate'; rate: number; base: boolean; label: string }
  | { kind: 'excluded' };

function incentiveRule(r: RawRow): IncRule | null {
  const f = INC.get(r.brand);
  if (!f) return null;
  const item = f.items.find((i) => i.productNo === String(r.productId));
  if (item?.basis === 'excluded') return { kind: 'excluded' };
  if (item?.basis === 'per_unit') return { kind: 'per_unit', amount: item.amount ?? 0 };
  if (item?.basis === 'rate') return { kind: 'rate', rate: item.rate ?? 0, base: false, label: '' };
  // 밥풀떼기 — 두 번째 기본요율이 카드결제 가능 매장(1.3%)
  const base = r.cardPayment && f.baseRates[1] ? f.baseRates[1] : f.baseRates[0];
  return { kind: 'rate', rate: base?.rate ?? 0, base: true, label: base?.label ?? '' };
}

interface Rules {
  groups: Group[];
  logi: LogiRule | null;
  inc: IncRule | null;
  js: JangsungBrand | null;
  pbType: 'PB' | 'NB' | null;
  /** NB 본사 지급 % — 브랜드 기본 또는 상품 별도 요율. 정성유통 브랜드가 아니면 null */
  nbRate: number | null;
  /** PB · NB 분류 예외(수기 정산 리스트) — 없으면 null */
  cls: ProductClass | null;
  /** 원가 보정 — 없으면 null */
  override: CostOverride | null;
  /** 실제 원가(마진) · 본사에 보여 주는 매입가(본사 지급액) — 1개당 */
  cost: number | null;
  settle: number | null;
}

export function rulesOf(r: RawRow): Rules {
  const override = findOverride(r.productId, r.quoteId);
  const oc = override ? overrideCost(override, r.unitCost) : null;
  const logi = LOGI.get(`${r.brand}|${r.productId}`) ?? null;
  // 김치찜 삼겹처럼 물류수수료 상품이 매출장려금(건당)에도 있으면 같은 돈이라 물류수수료로 한 번만 뺀다
  const inc = logi ? null : incentiveRule(r);
  // 사계절실비식당 양정점의 안주일체 전용상품처럼, 원가 보정에서 다른 브랜드 전용상품으로 정한 상품은 그 브랜드 규칙으로 정산한다
  // 정성유통 공통 견적서 안 프랜차이즈는 브랜드가 제각각이라 견적서 쪽 이름(settleQuoteBrand)으로 찾는다
  const js =
    JS.get(r.brand) ??
    (r.settleQuoteBrand ? JS.get(r.settleQuoteBrand) : undefined) ??
    (override?.exclusive ? (JS.get(override.brand) ?? null) : null);
  const cls = js ? findProductClass(r.productId, js.name, r.quoteId) : null;
  const groups: Group[] = [];
  if (LOGI_BRANDS.has(r.brand)) groups.push('logistics');
  if (INC.has(r.brand)) groups.push('incentive');
  if (js) groups.push('jangsung');
  return {
    groups,
    logi,
    inc,
    js,
    // 분류 예외(product-class.ts)가 먼저. 없으면 ERP 상품 타입 '전용' 이거나 원가 보정에서 전용상품으로 정한 상품이 PB
    pbType: js
      ? (cls?.settleAs ?? (r.productType === '전용' || override?.exclusive ? 'PB' : 'NB'))
      : null,
    nbRate: js ? (cls?.nbRate ?? js.nbRate) : null,
    cls,
    override,
    cost: oc ? oc.actual : r.unitCost,
    settle: oc ? oc.settle : r.unitCost,
  };
}

// ── 공제 계산 ────────────────────────────────────────────────

const ZERO: Deductions = {
  app: 0,
  logistics: 0,
  hq: 0,
  salesIncentive: 0,
  trunk: 0,
};
export const sumDeductions = (d: Deductions) =>
  d.app + d.logistics + d.hq + d.salesIncentive + d.trunk;

/** 간선비 — 트럭비(간선 매출 × 한 달 트럭비 %) + 매장별 간선 매출 × 간선업체 % */
export function trunkOf(t: TrunkPart | null) {
  if (!t) return null;
  const sales = Object.entries(t.sales).map(([id, amount]) => ({
    amount,
    rate: trunkRate(Number(id)),
  }));
  return calcTrunk({ tripCost: TRUNK_TRIP_COST, share: t.share, sales });
}

/**
 * 금액(amount) · 수량(qty)에서 장한이 내는 돈 — 1개당이면 판매가 · 1, 기간이면 순매출 · 수량.
 * 프랜차이즈 매출장려금은 식자재쿡이 본사에 내는 돈이라 빼지 않는다(정산 백과사전 용어 「매출장려금」).
 * 정성유통 브랜드의 본사 지급액은 장한이 본사에 바로 내므로 뺀다.
 * PB 본사 지급액은 본사에 보여 주는 매입금액(settle)이 있어야 하므로 null 이면 hq 를 0 으로 두고 known=false.
 * settle 은 보통 실제 매입과 같고, 원가 보정 상품만 다르다(속리산김치 36,000 등).
 */
function deduct(r: RawRow, rules: Rules, amount: number, qty: number, settle: number | null) {
  const d: Deductions = { ...ZERO, app: pct(amount, APP_FEE_RATE) };
  let known = true;
  const { logi, js, pbType, nbRate } = rules;
  if (logi && r.storeType === 'franchise') {
    if (logi.kind === 'per_unit') d.logistics = logi.amount * qty;
    if (logi.kind === 'rate') d.logistics = pct(amount, logi.rate);
  }
  if (js) {
    if (pbType === 'PB' && js.pbMargin != null) {
      // PB 본사 지급액 = 판매금액 − 본사에 보여 주는 매입 − 장한마진(판매금액 × 마진율)
      if (settle == null) known = false;
      else d.hq = amount - settle - pct(amount, js.pbMargin);
    }
    if (pbType === 'NB' && nbRate) d.hq = pct(amount, nbRate);
    d.salesIncentive = calcJangsungIncentive(amount, r.taxType === 'taxable', SALES_INCENTIVE_RATE);
  }
  return { d, known };
}

/** 계산 내역 문구 — 드로어 영수증 · 표 툴팁 */
function basisOf(r: RawRow, rules: Rules): Basis[] {
  const b: Basis[] = [{ key: 'app', text: `식자재쿡 앱 사용료 ${APP_FEE_RATE}%` }];
  const { logi, inc, js, pbType, override, cls, nbRate } = rules;
  if (logi) {
    const how =
      logi.kind === 'per_unit'
        ? `1개당 ${won(logi.amount)}원`
        : logi.kind === 'rate'
          ? `판매금액의 ${logi.rate}%`
          : '유니폼 — 판매액을 수국칼에 돌려줌(별도 규칙)';
    b.push({
      key: 'logistics',
      text:
        r.storeType === 'franchise'
          ? `물류수수료 — ${how}`
          : `물류수수료 — 직영점이라 없음(가맹점은 ${how})`,
    });
    if (INC.has(r.brand))
      b.push({ key: 'incentive', text: '매출장려금 — 물류수수료로 이미 빼서 따로 빼지 않음' });
  }
  if (inc) {
    const how =
      inc.kind === 'excluded'
        ? '매출제외(0원)'
        : inc.kind === 'per_unit'
          ? `건당 ${won(inc.amount)}원`
          : inc.base
            ? `기본요율 ${inc.rate}%${inc.label ? ` (${inc.label})` : ''}`
            : `요율지급 ${inc.rate}%`;
    b.push({
      key: 'incentive',
      text: `매출장려금 ${how} — 식자재쿡이 내는 돈이라 장한 마진에서 빼지 않음`,
    });
  }
  if (js) {
    if (js.name !== r.brand)
      b.push({
        key: 'hq',
        text: `${js.name} 전용상품 — ${r.quoteName} 견적서에 있지만 ${js.name} 정산 때 함께 정산합니다`,
      });
    if (pbType === 'PB' && override?.exclusive)
      b.push({
        key: 'hq',
        text:
          rules.settle != null && js.pbMargin != null
            ? `전용상품 본사 지급액 — 판매금액 − 본사에 보여 주는 매입가 ${won(rules.settle)}원 − 판매금액 × ${js.pbMargin}%(장한 마진)`
            : '전용상품 본사 지급액 — 실제 원가를 몰라 아직 계산하지 못함',
      });
    else if (pbType === 'PB')
      b.push({
        key: 'hq',
        text:
          js.pbMargin != null
            ? `PB 본사 지급액 — 판매금액 − 매입 − 판매금액 × ${js.pbMargin}%(장한 마진)${cls ? ' · ERP 는 기본이지만 수기 정산 리스트대로 PB' : ''}`
            : 'PB 본사 지급액 — 없음',
      });
    else
      b.push({
        key: 'hq',
        text: nbRate
          ? `NB 본사 지급액 — 판매금액의 ${nbRate}%${cls?.nbRate != null ? `(별도 요율 · 브랜드 기본 ${js.nbRate ?? 0}%)` : ''}${cls && cls.erpType === '전용' ? ' · ERP 는 전용이지만 수기 정산 리스트대로 NB' : ''}`
          : 'NB 본사 지급액 — 없음',
      });
    b.push({
      key: 'salesIncentive',
      text: `정성유통 장려금 — ${r.taxType === 'taxable' ? '판매금액 ÷ 1.1(부가세 제외)' : '판매금액(면세)'} × ${SALES_INCENTIVE_RATE}%`,
    });
  }
  if (r.tr30) {
    // 트럭비는 한 달 단위라 모든 간선 행이 같은 비율 — 이 행 값으로 되돌려 구한다(물건값의 몇 %)
    const trSales = Object.values(r.tr30.sales).reduce((a, v) => a + v, 0);
    const truck = trSales ? ((TRUNK_TRIP_COST * r.tr30.share) / trSales) * 100 : 0;
    const one = (v: number) => `${v.toFixed(1).replace(/\.0$/, '')}%`;
    b.push({
      key: 'trunk',
      text: `간선비 — 간선으로 보낸 물건값의 경기 · 강릉 ${one(truck + 7.7)} · 경북 ${one(truck + 6)}, 「12월」 순마진에서만 뺍니다`,
    });
    if (Object.keys(r.tr30.sales).some((id) => trunkPending(Number(id))))
      b.push({
        key: 'trunk',
        text: `간선비 미정 — 제주 매장은 간선업체 금액을 아직 몰라 트럭비(${one(truck)})만 뺐습니다`,
      });
  }
  return b;
}

function unitOf(r: RawRow, rules: Rules): UnitResult {
  const fromQuote = r.inQuote && r.salePrice != null && r.salePrice > 0;
  const price = fromQuote ? r.salePrice! : (r.avgPrice30 ?? r.salePrice ?? 0);
  const cost = rules.cost;
  const { d, known } = deduct(r, rules, price, 1, rules.settle);
  const share = known ? price - sumDeductions(d) : null;
  const margin = share != null && cost != null ? share - cost : null;
  return {
    price,
    priceSource: fromQuote ? 'quote' : 'avg',
    deductions: d,
    share: share ?? price - sumDeductions(d),
    cost,
    margin,
    marginRate: margin != null && price ? (margin / price) * 100 : null,
  };
}

function periodOf(r: RawRow, rules: Rules, span: '7' | '30'): PeriodResult {
  const tr = trunkOf(span === '7' ? r.tr7 : r.tr30);
  const qty = span === '7' ? r.q7 : r.q30;
  const sales = span === '7' ? r.s7 : r.s30;
  const refund = span === '7' ? r.r7 : r.r30;
  const nc = span === '7' ? r.nc7 : r.nc30;
  const net = sales - refund;
  // 매입 = 주문 시점(없으면 현재) 매입가 × 수량. 그래도 모르는 수량은 행의 매입가로 채우고, 그것도 없으면 모름
  let cost: number | null = span === '7' ? r.c7 : r.c30;
  if (nc > 0) cost = r.unitCost != null ? cost + nc * r.unitCost : null;
  let settle = cost;
  if (rules.override) {
    // 원가 보정 상품 — 주문 시점 매입가 대신 실제 원가 · 본사에 보여 주는 매입가 × 수량
    cost = rules.cost != null ? rules.cost * qty : null;
    settle = rules.settle != null ? rules.settle * qty : null;
  }
  const { d, known } = deduct(r, rules, net, qty, settle);
  d.trunk = tr?.total ?? 0;
  const margin = cost != null && known ? net - sumDeductions(d) - cost : null;
  return { qty, sales, refund, net, deductions: d, cost, margin };
}

/** 목데이터 한 줄 → 계산된 한 줄 */
export function calcRow(r: RawRow): MarginRow {
  const rules = rulesOf(r);
  const unit = unitOf(r, rules);
  const p7 = periodOf(r, rules, '7');
  const p30 = periodOf(r, rules, '30');
  const flags: Flag[] = [];
  if (r.bundle) flags.push('bundle');
  if (r.partnerId == null || !JANGHAN_PARTNER_IDS.includes(r.partnerId)) flags.push('non_janghan');
  if (r.inQuote && r.salePrice === 0) flags.push('zero_price');
  if (rules.logi?.kind === 'uniform') flags.push('special');
  if (rules.override) flags.push('cost_override');
  if (rules.override && rules.cost == null) flags.push('cost_input');
  else if (rules.cost == null || (r.q30 > 0 && p30.cost == null)) flags.push('cost_missing');
  if (r.tr30) flags.push('trunk');
  if (r.tr30 && Object.keys(r.tr30.sales).some((id) => trunkPending(Number(id))))
    flags.push('trunk_pending');
  if (r.customerType === 'app_buyer') flags.push('app_buyer');
  if (r.specialBusinessId) flags.push('special_price');
  if (unit.margin != null && unit.margin < 0) flags.push('loss');
  if (!r.inQuote) flags.push('not_in_quote');
  if (r.fb30 > 0) flags.push('cost_fallback');
  if (r.es30 > 0) flags.push('cost_estimate');
  const counted = !flags.some((f) =>
    (['non_janghan', 'zero_price', 'special', 'cost_missing', 'cost_input'] as Flag[]).includes(f),
  );
  const o = rules.override;
  const t30 = trunkOf(r.tr30);
  return {
    ...r,
    key: r.rowKey ?? `${r.productId}-${r.quoteId}-${r.storeType}-${r.cardPayment ? 'c' : 'n'}`,
    groups: rules.groups,
    pbType: rules.pbType,
    unit,
    p7,
    p30,
    basis: basisOf(r, rules),
    override: o
      ? {
          memo: o.memo,
          exclusive: o.exclusive,
          actual: rules.cost,
          settle: rules.settle,
          erp: r.unitCost,
          how: o.actual.kind,
          yieldInput: o.actual.kind === 'yield' ? o.actual : null,
        }
      : null,
    trunk30:
      t30 && r.tr30
        ? {
            ...t30,
            qty: r.tr30.qty,
            sales: Object.values(r.tr30.sales).reduce((a, b) => a + b, 0),
            stores: Object.keys(r.tr30.sales).length,
            perUnit: r.tr30.qty ? Math.round(t30.total / r.tr30.qty) : null,
          }
        : null,
    flags,
    counted,
  };
}

// ── 간선 트럭비 다시 나누기 ───────────────────────────────────

/**
 * 수수료 있는 매장 · 없는 매장의 간선 날을 합친다 — 같은 트럭에 같이 실려 가므로 한 달 트럭비 % 는 둘을 합친 간선 매출로 정한다.
 * 간선 날이 같으면 트럭 횟수는 그대로(12월은 수수료 없는 매장 간선 날이 모두 수수료 있는 매장 간선 날과 같다).
 */
export function mergeTrunkDays(...metas: (MarginMeta | undefined)[]): MarginMeta['trunk']['days'] {
  const m = new Map<string, Record<string, number>>();
  for (const meta of metas)
    for (const d of meta?.trunk.days ?? []) {
      const s = { ...(m.get(d.date) ?? {}) };
      for (const [id, v] of Object.entries(d.sales)) s[id] = (s[id] ?? 0) + v;
      m.set(d.date, s);
    }
  return [...m].sort(([a], [b]) => a.localeCompare(b)).map(([date, sales]) => ({ date, sales }));
}

/** 행의 트럭비 몫(share)을 합친 간선 날 기준으로 다시 계산한다 — share = 행 간선 매출 × 간선 횟수 ÷ 한 달 간선 매출 */
export function rescaleTrunk(rows: RawRow[], days: MarginMeta['trunk']['days']): RawRow[] {
  const month = days.reduce((a, d) => a + Object.values(d.sales).reduce((x, v) => x + v, 0), 0);
  if (!month) return rows;
  const fix = (t: TrunkPart | null) =>
    t && {
      ...t,
      share: (Object.values(t.sales).reduce((a, v) => a + v, 0) * days.length) / month,
    };
  return rows.map((r) => (r.tr30 || r.tr7 ? { ...r, tr30: fix(r.tr30), tr7: fix(r.tr7) } : r));
}

// ── 합계 ────────────────────────────────────────────────────

export interface Totals {
  rows: number;
  qty: number;
  sales: number;
  refund: number;
  net: number;
  deductions: Deductions;
  cost: number;
  margin: number;
  /** 마진율 = 순마진 ÷ 순매출 */
  marginRate: number | null;
}

export function sumPeriod(rows: MarginRow[], span: 'p7' | 'p30'): Totals {
  const t: Totals = {
    rows: 0,
    qty: 0,
    sales: 0,
    refund: 0,
    net: 0,
    deductions: { ...ZERO },
    cost: 0,
    margin: 0,
    marginRate: null,
  };
  for (const row of rows) {
    const p = row[span];
    if (p.margin == null) continue;
    t.rows += 1;
    t.qty += p.qty;
    t.sales += p.sales;
    t.refund += p.refund;
    t.net += p.net;
    t.cost += p.cost ?? 0;
    t.margin += p.margin;
    for (const k of Object.keys(ZERO) as (keyof Deductions)[]) t.deductions[k] += p.deductions[k];
  }
  t.marginRate = t.net ? (t.margin / t.net) * 100 : null;
  return t;
}

/**
 * 읽는 법 예시 — 판매가에서 %들을 빼면 장한 몫, 거기서 매입가를 빼면 개당 마진
 * 예) 10,000원 · 매입 8,000원 · 2% · 1% · 2% → 장한 몫 9,500원 · 개당 1,500원
 */
export function simpleUnit(price: number, cost: number, rates: number[]) {
  const parts = rates.map((rate) => pct(price, rate));
  const share = price - parts.reduce((a, b) => a + b, 0);
  return { parts, share, margin: share - cost };
}
