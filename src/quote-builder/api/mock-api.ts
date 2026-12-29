// 목업 API — src/mock/*.json 을 읽고, 작성 중 내용 · 결재 요청은 localStorage 에 둔다.
// 실데이터 JSON(../mock/*.json, real-data.ts)이 있으면 견적서 목록 · 상품은 실데이터를 쓰고,
// 없으면 기존 목업(견적서 #321 하나)으로 대체한다.
// 실제 API 가 생기면 이 파일의 함수 이름 · 반환 모양을 그대로 두고 안만 바꾼다.
import { brandRulesForQuote } from '@/settlement-guide/libs/brand-rules';
import { feeDefaultsFromRules, lineFeesFromRules } from '../libs/brand-defaults';
import estimateJson from '@/mock/estimate_321.json';
import feeJson from '@/mock/fee_settings.json';
import franchisesJson from '@/mock/franchises_search.json';
import outsideJson from '@/mock/outside_90d.json';
import productSalesJson from '@/mock/product_sales_2569.json';
import salesJson from '@/mock/sales_90d.json';
import {
  COST_OVERRIDES,
  findOverride,
  type CostOverride,
} from '@/settlement-guide/config/cost-overrides';
import { yieldCost } from '@/settlement-guide/libs/pb-calc';
import type {
  ApprovalRequest,
  CostOverrideDraft,
  EstimateMeta,
  EstimateSummary,
  FeeKind,
  FeeMode,
  FeeSetting,
  PriceMode,
  QuoteDraft,
  QuoteLine,
  SalesData,
} from '../types';
import { loadRealDiscounts, loadRealEstimates, loadRealLines, type RawLine } from './real-data';

export { loadRealDataInfo, REAL_DATA_MISSING } from './real-data';

const wait = <T>(v: T, ms = 150) => new Promise<T>((r) => setTimeout(() => r(v), ms));
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));

const KEY = {
  applied: (id: number) => `qb.applied.${id}`,
  draft: (id: number) => `qb.draft.${id}`,
  approvals: 'qb.approvals',
};

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}
const write = (key: string, v: unknown) => localStorage.setItem(key, JSON.stringify(v));

/* ───────── 목업 원본 → 화면 모델 ───────── */

const est = estimateJson.estimate;

/** 백마진 예시 — 목업 JSON 에는 없어 여기서 덧붙인다(_synthetic) */
const SYNTHETIC_INVOICE: Record<number, { price: number; memo: string }> = {
  24078: { price: 17000, memo: '[예시] 백마진 500원/개 · 장한유통' },
  24086: { price: 10200, memo: '[예시] 백마진 700원/개' },
};

const INHERIT: FeeSetting = { mode: 'inherit', value: null };

/**
 * 정산가 지정 상품 예시 — 안주일체 견적서(#277) 상품을 이 견적서 목업에 [예시] 줄로 붙인다.
 * 판매가 · ERP 매입가는 장한 마진 목데이터(2026-12-27) 값
 */
const SYNTHETIC_OVERRIDE_LINES = [
  { id: 990034, productId: 10034, category: '김치', listPrice: 48000, erpCost: 30000 },
  { id: 990151, productId: 10151, category: '수산', listPrice: 58750, erpCost: null },
];
const OVERRIDE_NAME: Record<number, string> = {
  10034: '[예시] 속리산김치(배추국내,고추중국) 10kg BOX',
  10151: '[예시] 포클랜드오징어(원양산)(M)(10미)(봉)',
};

function overrideDraft(productId: number, erpCost: number | null): CostOverrideDraft | null {
  const o = COST_OVERRIDES.find((x) => x.productId === productId);
  return o ? draftOf(o, erpCost) : null;
}

function draftOf(o: CostOverride, erpCost: number | null): CostOverrideDraft {
  const y = o.actual.kind === 'yield' ? o.actual : null;
  return {
    exclusive: o.exclusive,
    how: y ? 'yield' : 'erp',
    erpCost,
    rawLabel: y?.rawLabel ?? '',
    rawCost: y?.rawCost ?? null,
    processingCost: y?.processingCost ?? null,
    units: y?.units ?? null,
    settle: o.settle.kind === 'fixed' ? o.settle.value : null,
    memo: o.memo,
  };
}

/** 정산가 지정 상품의 실제 원가 — ERP 그대로 또는 (원물값 + 손질비) ÷ 나온 개수 */
export const overrideActual = (c: CostOverrideDraft) =>
  c.how === 'yield' ? yieldCost(c) : c.erpCost;

function initialDraft(): QuoteDraft {
  const overrides = feeJson.overrides as {
    line_id: number;
    kind: FeeKind;
    mode: FeeMode;
    value: number;
  }[];
  const ov = (lineId: number, kind: FeeKind): FeeSetting => {
    const o = overrides.find((x) => x.line_id === lineId && x.kind === kind);
    return o ? { mode: o.mode, value: o.value } : { ...INHERIT };
  };
  const lines: QuoteLine[] = est.lines.map((l) => {
    const p = l.product;
    const purchase = p.master_purchase_price || p.recent_purchase_price || null;
    const inv = SYNTHETIC_INVOICE[l.id];
    return {
      id: l.id,
      productId: p.id,
      name: p.name,
      category: p.category_name,
      company: p.temp_company_name,
      listPrice: p.price,
      purchase,
      invoicePurchase: inv?.price ?? null,
      invoiceMemo: inv?.memo ?? '',
      mode: l.price_mode as PriceMode,
      value: l.value == null ? null : Number(l.value),
      logistics: ov(l.id, 'logistics'),
      incentive: ov(l.id, 'incentive'),
      costOverride: null,
      synthetic: '_synthetic' in l,
    };
  });
  for (const x of SYNTHETIC_OVERRIDE_LINES) {
    const costOverride = overrideDraft(x.productId, x.erpCost);
    lines.push({
      id: x.id,
      productId: x.productId,
      name: OVERRIDE_NAME[x.productId],
      category: x.category,
      company: '장한유통',
      listPrice: x.listPrice,
      purchase: costOverride ? overrideActual(costOverride) : x.erpCost,
      invoicePurchase: null,
      invoiceMemo: '',
      mode: 'no_discount',
      value: null,
      logistics: { ...INHERIT },
      incentive: { ...INHERIT },
      costOverride,
      synthetic: true,
    });
  }
  const extras = outsideJson.items.map((x) => ({
    productId: x.id,
    name: x.name,
    category: x.category_name,
    listPrice: x.price,
    purchase: x.master_purchase_price || x.recent_purchase_price || null,
    rulePrice: x.rule_price,
    ruleLabel: x.rule_label,
    avgPrice: x.avg_price,
    monthlyQty: x.monthly_qty,
    logistics: { ...INHERIT },
    incentive: { ...INHERIT },
  }));
  return {
    estimateId: est.id,
    lines,
    extras,
    priceDefault: { mode: 'no_discount', value: null },
    feeDefaults: {
      logistics: feeJson.defaults.logistics as FeeSetting,
      incentive: feeJson.defaults.incentive as FeeSetting,
    },
    settings: feeJson.assumptions as QuoteDraft['settings'],
  };
}

/* ───────── 실데이터 → 화면 모델 ───────── */

/** 실데이터 줄 id — 엑셀에 줄 id 가 없어 견적서ID × 100000 + 순번(같은 상품이 두 줄인 견적서가 있다) */
const realLineId = (estimateId: number, index: number) => estimateId * 100000 + index + 1;

/**
 * 엑셀 「견적 상품」 → QuoteLine
 * - 방식: 숨김 > 할인제외 > 고정마진율 ≠ 0 > 고정할인율 ≠ 0 > 견적특별가 > 0(직접입력) > 기본값(inherit)
 *   (서버 가격설정방식과 같은 순서. 기존 목업 estimate_321.json 의 raw → price_mode 와도 같다)
 * - 실제 매입가: 기준매입단가 우선, 0 이면 최근매입단가, 둘 다 0 이면 null
 *   (엑셀 「견적가마진율」 · 기존 목업과 같은 기준)
 * - 정산가 지정 규칙(settlement-guide/config/cost-overrides.ts)이 이 견적서 · 상품에 있으면 붙인다
 */
export function realLineToQuoteLine(raw: RawLine, estimateId: number, index: number): QuoteLine {
  const erp = raw.masterPurchase || raw.recentPurchase || null;
  const [mode, value]: [PriceMode, number | null] = raw.hidden
    ? ['hidden', null]
    : raw.noDiscount
      ? ['no_discount', null]
      : raw.marginRate !== 0
        ? ['fixed_margin', raw.marginRate]
        : raw.discountRate !== 0
          ? ['fixed_discount', raw.discountRate]
          : raw.specialPrice > 0
            ? ['fixed_price', raw.specialPrice]
            : ['inherit', null];
  const o = findOverride(raw.productId, estimateId);
  const costOverride = o ? draftOf(o, erp) : null;
  return {
    id: realLineId(estimateId, index),
    productId: raw.productId,
    name: raw.name,
    category: raw.category,
    // 엑셀에 공급사(임시사업자) 칸이 없다
    company: '',
    listPrice: raw.listPrice,
    purchase: costOverride ? overrideActual(costOverride) : erp,
    invoicePurchase: null,
    invoiceMemo: '',
    mode,
    value,
    logistics: { ...INHERIT },
    incentive: { ...INHERIT },
    costOverride,
    productType: raw.productType,
  };
}

async function realDraft(estimateId: number): Promise<QuoteDraft> {
  const [raws, summary] = await Promise.all([loadRealLines(estimateId), findReal(estimateId)]);
  // 물류수수료 · 장려금은 엑셀에 없어 백과사전 브랜드 규칙으로 채운다(규칙 없는 브랜드는 없음 그대로)
  const franchise = summary?.franchise ?? '';
  const rules = brandRulesForQuote(franchise, estimateId);
  return {
    estimateId,
    lines: raws.map((r, i) => ({
      ...realLineToQuoteLine(r, estimateId, i),
      ...lineFeesFromRules(rules, franchise, r.productId, r.productType),
    })),
    // 견적서 밖 주문 상품은 엑셀에 없다
    extras: [],
    priceDefault: { mode: 'no_discount', value: null },
    feeDefaults: feeDefaultsFromRules(rules),
    // 지금 ERP 견적가에는 물류수수료 · 본사 장려금이 이미 들어 있다(마진율에 포함) — 위에 더하지 않는다
    settings: { ...(feeJson.assumptions as QuoteDraft['settings']), feesIncluded: true },
  };
}

/** 실데이터에서 견적서 하나 — 실데이터가 없거나 그 id 가 없으면 null */
async function findReal(id: number): Promise<EstimateSummary | null> {
  const list = await loadRealEstimates();
  return list?.find((e) => e.id === id) ?? null;
}

/** 기존 목업(franchises_search.json) → EstimateSummary — 실데이터가 없을 때 목록용 */
function mockSummaries(): EstimateSummary[] {
  return franchisesJson.items.flatMap((f) =>
    f.estimates.map((e) => {
      const lines = est.id === e.id ? est.lines : [];
      const count = (pt: string) => lines.filter((l) => l.product_type === pt).length;
      return {
        id: e.id,
        franchise: f.name,
        franchiseId: f.id,
        contractType: e.contract_type,
        status: (e.is_canceled
          ? '취소'
          : !e.is_contracted
            ? '견적중(미계약)'
            : '계약-적용중') as EstimateSummary['status'],
        estimatedAt: e.estimated_at,
        startDate: e.start_date || null,
        endDate: e.end_date || null,
        minOrder: e.minimum_order_amount,
        lineCount: e.product_count,
        typeCounts: { 기본: count('01'), 범용: count('02'), 전용: count('03') },
        marginSetCount: lines.filter((l) => l.raw.margin_rate !== 0).length,
        discountSetCount: lines.filter((l) => l.raw.discount_rate !== 0).length,
        hiddenCount: lines.filter((l) => l.raw.is_hidden).length,
        noDiscountCount: lines.filter((l) => l.raw.is_excepted_from_discount).length,
        avgDiscountRate: null,
        partners: e.partners,
        storeCount: 0,
      };
    }),
  );
}

/** 견적서 목록 — 실데이터가 있으면 302건, 없으면 기존 목업 */
export async function listEstimates(): Promise<EstimateSummary[]> {
  return wait((await loadRealEstimates()) ?? mockSummaries());
}

/* ───────── 조회 ───────── */

export type FranchiseHit = {
  id: number;
  name: string;
  estimates: {
    id: number;
    contractType: string;
    startDate: string;
    endDate: string;
    statusLabel: string;
    productCount: number;
  }[];
};

export async function searchFranchises(keyword: string): Promise<FranchiseHit[]> {
  const k = keyword.trim();
  const real = await loadRealEstimates();
  if (real) {
    const byFranchise = new Map<number, FranchiseHit>();
    for (const e of real) {
      if (k && !e.franchise.includes(k)) continue;
      const hit = byFranchise.get(e.franchiseId) ?? {
        id: e.franchiseId,
        name: e.franchise,
        estimates: [],
      };
      hit.estimates.push({
        id: e.id,
        contractType: e.contractType,
        startDate: e.startDate ?? '',
        endDate: e.endDate ?? '',
        statusLabel: e.status,
        productCount: e.lineCount,
      });
      byFranchise.set(e.franchiseId, hit);
    }
    return wait([...byFranchise.values()]);
  }
  const items = franchisesJson.items
    .filter((f) => !k || f.name.includes(k))
    .map((f) => ({
      id: f.id,
      name: f.name,
      estimates: f.estimates.map((e) => ({
        id: e.id,
        contractType: e.contract_type,
        startDate: e.start_date,
        endDate: e.end_date,
        statusLabel: e.status_label,
        productCount: e.product_count,
      })),
    }));
  return wait(items);
}

export async function getEstimateMeta(id: number): Promise<EstimateMeta> {
  const real = await findReal(id);
  if (real) {
    const rules = (await loadRealDiscounts()).filter((d) => d.estimateId === id);
    return wait({
      id: real.id,
      franchiseId: real.franchiseId,
      franchiseName: real.franchise,
      contractType: real.contractType,
      // 날짜가 없으면 '' (EstimateMeta 는 string)
      startDate: real.startDate ?? '',
      endDate: real.endDate ?? '',
      statusLabel: real.status,
      partners: real.partners,
      productCount: real.lineCount,
      // 프랜차이즈 기본 수수료율(통합 · PB · NB)은 엑셀에 없다
      defaults: { integrated: 0, pb: 0, nb: 0 },
      categoryRules: rules.map((d) => ({
        category: d.category,
        rate: d.rate,
        partner: d.partner,
        note: d.tempCompany ? `${d.kind} · 임시사업자 ${d.tempCompany}만` : d.kind,
      })),
    });
  }
  if (id !== est.id) throw new Error('견적서를 찾을 수 없습니다');
  return wait({
    id: est.id,
    franchiseId: est.franchise.id,
    franchiseName: est.franchise.name,
    contractType: est.contract_type,
    startDate: est.start_date,
    endDate: est.end_date,
    statusLabel: est.status_label,
    partners: est.partners,
    productCount: est.lines.length,
    defaults: est.franchise.defaults,
    categoryRules: est.category_discounts.map((c) => ({
      category: c.category,
      rate: c.rate,
      partner: c.partner,
      note: c.note,
    })),
  });
}

/** 지금 적용 중인 내용(승인된 마지막 안) */
export async function getApplied(id: number): Promise<QuoteDraft> {
  const saved = read<QuoteDraft>(KEY.applied(id));
  if (saved) return wait(saved);
  if (await findReal(id)) return wait(await realDraft(id));
  if (id !== est.id) throw new Error('견적서를 찾을 수 없습니다');
  return wait(initialDraft());
}

/** 작성 중 내용 — 없으면 적용 중 내용에서 시작 */
export async function getDraft(id: number): Promise<QuoteDraft> {
  return wait(read<QuoteDraft>(KEY.draft(id)) ?? clone(await getApplied(id)));
}

/** 임시 저장 — 적용되지 않는다 */
export function saveDraft(draft: QuoteDraft): Promise<{ savedAt: string }> {
  write(KEY.draft(draft.estimateId), draft);
  return wait({ savedAt: new Date().toISOString() });
}

export function getSales(): Promise<SalesData> {
  const products: SalesData['products'] = {};
  for (const [pid, v] of Object.entries(salesJson.products)) {
    products[pid] = {
      qty: v.qty,
      monthlyQty: v.monthly_qty,
      orders: v.orders,
      lastOrderAt: v.last_order_at,
      avgPrice: v.avg_price,
    };
  }
  return wait({ label: salesJson.label, days: salesJson.days, stores: salesJson.stores, products });
}

export type ProductSales = {
  byMonth: { month: string; qty: number; orders: number }[];
  byStore: { store: string; qty: number; orders: number; lastOrderAt: string }[];
  recent: { orderAt: string; store: string; count: number; price: number; state: string }[];
};

/** 상품 주문 이력 — 목업은 2569 만 자세히 있다 */
export function getProductSales(productId: number): Promise<ProductSales | null> {
  if (productId !== productSalesJson.product.id) return wait(null);
  const p = productSalesJson;
  return wait({
    byMonth: p.by_month,
    byStore: p.by_store.map((s) => ({
      store: s.store,
      qty: s.qty,
      orders: s.orders,
      lastOrderAt: s.last_order_at,
    })),
    recent: p.recent_orders.map((o) => ({
      orderAt: o.order_at,
      store: o.store,
      count: o.count,
      price: o.price,
      state: o.state_label,
    })),
  });
}

/* ───────── 결재 ───────── */

const allApprovals = () => read<ApprovalRequest[]>(KEY.approvals) ?? [];
const saveApprovals = (list: ApprovalRequest[]) => write(KEY.approvals, list);

export function listApprovals(): Promise<ApprovalRequest[]> {
  return wait(allApprovals().sort((a, b) => b.requestedAt.localeCompare(a.requestedAt)));
}

export function getApproval(id: string): Promise<ApprovalRequest> {
  const a = allApprovals().find((x) => x.id === id);
  return a ? wait(a) : Promise.reject(new Error('결재 요청을 찾을 수 없습니다'));
}

export async function submitApproval(input: {
  draft: QuoteDraft;
  memo: string;
  requester: string;
  franchiseName: string;
}): Promise<ApprovalRequest> {
  const list = allApprovals();
  if (list.some((a) => a.estimateId === input.draft.estimateId && a.status === 'pending'))
    throw new Error('이미 결재를 기다리는 요청이 있습니다');
  const base = await getApplied(input.draft.estimateId);
  const req: ApprovalRequest = {
    id: `AP-${Date.now().toString(36).toUpperCase()}`,
    estimateId: input.draft.estimateId,
    franchiseName: input.franchiseName,
    requester: input.requester,
    requestedAt: new Date().toISOString(),
    memo: input.memo,
    status: 'pending',
    base: clone(base),
    proposed: clone(input.draft),
  };
  write(KEY.draft(input.draft.estimateId), input.draft);
  saveApprovals([...list, req]);
  return wait(req);
}

function decide(id: string, patch: Partial<ApprovalRequest>) {
  const list = allApprovals();
  const i = list.findIndex((x) => x.id === id);
  if (i < 0) throw new Error('결재 요청을 찾을 수 없습니다');
  if (list[i].status !== 'pending') throw new Error('이미 처리된 요청입니다');
  list[i] = { ...list[i], ...patch, decidedAt: new Date().toISOString() };
  saveApprovals(list);
  return list[i];
}

/** 승인 — 이때 비로소 적용 중 내용이 바뀐다 */
export function approve(id: string, by: string): Promise<ApprovalRequest> {
  const a = decide(id, { status: 'approved', decidedBy: by });
  write(KEY.applied(a.estimateId), a.proposed);
  write(KEY.draft(a.estimateId), a.proposed);
  return wait(a);
}

export function reject(
  id: string,
  by: string,
  reason: string,
  lineComments: Record<string, string>,
): Promise<ApprovalRequest> {
  return wait(
    decide(id, { status: 'rejected', decidedBy: by, rejectReason: reason, lineComments }),
  );
}

/** 시연용 — 처음 상태로 되돌린다 */
export function resetDemo(): Promise<void> {
  Object.keys(localStorage)
    .filter((k) => k.startsWith('qb.') && k !== 'qb.theme')
    .forEach((k) => localStorage.removeItem(k));
  return wait(undefined);
}

/** 계산 확인 스크립트용 */
export const __initialDraft = initialDraft;

/** 상품 재고 수량 — estimate_321.json 의 product.quantity (견적서 값이 아니라 상품 정보) */
const STOCK = new Map<number, number>(
  (
    estimateJson as { estimate: { lines: { product: { id: number; quantity: number } }[] } }
  ).estimate.lines.map((l) => [l.product.id, l.product.quantity]),
);
export const stockOf = (productId: number): number | null => STOCK.get(productId) ?? null;
