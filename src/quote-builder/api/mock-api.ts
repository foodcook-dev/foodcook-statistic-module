// 목업 API — src/mock/*.json 을 읽고, 작성 중 내용 · 결재 요청은 localStorage 에 둔다.
// 실제 API 가 생기면 이 파일의 함수 이름 · 반환 모양을 그대로 두고 안만 바꾼다.
import estimateJson from '@/mock/estimate_321.json';
import feeJson from '@/mock/fee_settings.json';
import franchisesJson from '@/mock/franchises_search.json';
import outsideJson from '@/mock/outside_90d.json';
import productSalesJson from '@/mock/product_sales_2569.json';
import salesJson from '@/mock/sales_90d.json';
import { COST_OVERRIDES } from '@/settlement-guide/config/cost-overrides';
import { yieldCost } from '@/settlement-guide/libs/pb-calc';
import type {
  ApprovalRequest,
  CostOverrideDraft,
  EstimateMeta,
  FeeKind,
  FeeMode,
  FeeSetting,
  PriceMode,
  QuoteDraft,
  QuoteLine,
  SalesData,
} from '../types';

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
  if (!o) return null;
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

export function searchFranchises(keyword: string): Promise<FranchiseHit[]> {
  const k = keyword.trim();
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

export function getEstimateMeta(id: number): Promise<EstimateMeta> {
  if (id !== est.id) return Promise.reject(new Error('견적서를 찾을 수 없습니다'));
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
export function getApplied(id: number): Promise<QuoteDraft> {
  return wait(read<QuoteDraft>(KEY.applied(id)) ?? initialDraft());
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
