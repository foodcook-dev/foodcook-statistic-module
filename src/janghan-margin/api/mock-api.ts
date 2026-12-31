// 장한 마진 목업 API — mock/*.json 을 읽어 서버처럼 계산 · 거르기 · 정렬 · 페이지 나누기를 해서 돌려준다.
// 함수 이름 · 반환 모양은 api/types.ts 계약을 따른다. 실제 API 가 생기면 아래 함수 안만 axios 호출로 바꾼다.
//
// 실제 API 로 바꿀 때의 엔드포인트 모양(쿼리는 MarginQuery · ProductQuery · OrderQuery 필드 그대로, 페이지는 cursor · limit)
//   GET /margin/meta                                   → MetaResponse
//   GET /margin/summary?segment&customer&group&brand&q → SummaryResponse
//   GET /margin/products?{ProductQuery}&cursor&limit   → ProductPage   (flags 는 쉼표로 이어 보낸다)
//   GET /margin/checks/:kind?{MarginQuery}&cursor&limit → CheckPage    (kind: cost · input · loss · special · non)
//   GET /margin/orders?rowKeys&q&app&cursor&limit      → OrderPage     (rowKeys 는 쉼표로 이어 보낸다)
//
// 순수 TS — React · cook-ui 를 쓰지 않는다(scripts/check-margin-api.ts 가 tsx 로 그대로 부른다).
import { CUSTOMER_LABEL, SEGMENT_LABEL } from '../config/labels';
import {
  calcRow,
  mergeTrunkDays,
  rescaleTrunk,
  sumDeductions,
  sumPeriod,
} from '../libs/margin-calc';
import type {
  CustomerType,
  Flag,
  Group,
  MarginMeta,
  MarginRow,
  OrderLine,
  OrdersFile,
  RawRow,
} from '../types';
import {
  HIDDEN_FLAGS,
  type BrandSummary,
  type CheckKind,
  type CheckPage,
  type CheckRow,
  type MarginQuery,
  type MetaResponse,
  type OrderPage,
  type OrderQuery,
  type PageParams,
  type ProductPage,
  type ProductQuery,
  type SegmentSummary,
  type SummaryResponse,
  type ViewRow,
} from './types';

// ── 파일 읽기 ───────────────────────────────────────────────

/** mock/ 아래 파일 이름(확장자 빼고) */
export type MockFile = 'rows' | 'meta' | 'orders' | 'others-rows' | 'others-meta' | 'others-orders';

/** 파일 하나를 읽는다 — 없으면 undefined */
export type MockFileLoader = (name: MockFile) => Promise<unknown | undefined>;

type GlobMap = Record<string, () => Promise<{ default: unknown }>>;

// 목데이터(mock/*.json)는 git 에 올리지 않는다 — 파일이 없으면 glob 결과가 빈 객체가 되어 빌드가 깨지지 않는다.
// vite 는 import.meta.glob('문자열') 호출을 빌드 때 객체로 바꿔 쓴다(그래서 인자는 꼭 문자열 그대로 둔다).
// tsx(scripts/check-margin-api.ts)에는 import.meta.glob 이 없어 호출이 던지므로 try 로 감싸고 빈 객체로 둔다.
function globs(): Record<MockFile, GlobMap> {
  try {
    return {
      rows: import.meta.glob<{ default: unknown }>('../mock/rows.json'),
      meta: import.meta.glob<{ default: unknown }>('../mock/meta.json'),
      orders: import.meta.glob<{ default: unknown }>('../mock/orders.json'),
      'others-rows': import.meta.glob<{ default: unknown }>('../mock/others-rows.json'),
      'others-meta': import.meta.glob<{ default: unknown }>('../mock/others-meta.json'),
      'others-orders': import.meta.glob<{ default: unknown }>('../mock/others-orders.json'),
    };
  } catch {
    return {
      rows: {},
      meta: {},
      orders: {},
      'others-rows': {},
      'others-meta': {},
      'others-orders': {},
    };
  }
}

const globLoader = (): MockFileLoader => {
  const g = globs();
  return async (name) => {
    const l = Object.values(g[name])[0];
    return l ? (await l()).default : undefined;
  };
};

let readFile: MockFileLoader = globLoader();
/** 서버처럼 늦게 답한다(ms) */
let delayMs = 150;

/**
 * 확인 스크립트용 — 파일 읽기 · 지연을 바꾸고 캐시를 비운다.
 * tsx 에는 import.meta.glob 이 없어 fs 로 읽는 함수를 넣는다.
 */
export function __setLoaderForTest(loader: MockFileLoader, opts: { delayMs?: number } = {}) {
  readFile = loader;
  delayMs = opts.delayMs ?? 0;
  dataCache = undefined;
  ordersCache = undefined;
  productCache.clear();
}

const reply = <T>(value: T): Promise<T> =>
  delayMs > 0 ? new Promise((r) => setTimeout(() => r(value), delayMs)) : Promise.resolve(value);

// ── 한 번만 읽고 계산(모듈 캐시) ────────────────────────────

/** 행의 매장 묶음 · 손님 유형 */
const segmentOf = (r: RawRow) => r.segment ?? 'fee';
const customerOf = (r: RawRow): CustomerType => r.customerType ?? 'fee';

interface Data {
  /** 간선 트럭비를 두 묶음 합쳐 다시 나눈 원본 행 */
  raw: RawRow[];
  all: MarginRow[];
  meta: MarginMeta;
  feeMeta: MarginMeta;
  othersMeta: MarginMeta | null;
  othersReady: boolean;
  segments: SegmentSummary[];
  brandGroups: Record<string, Group[]>;
  trunkStores: MetaResponse['trunkStores'];
}

let dataCache: Promise<Data | null> | undefined;

/** rows · meta 를 읽어 계산한다 — 없으면 null */
async function buildData(): Promise<Data | null> {
  const [rows, meta, oRows, oMeta] = await Promise.all([
    readFile('rows'),
    readFile('meta'),
    readFile('others-rows'),
    readFile('others-meta'),
  ]);
  if (!rows || !meta) return null;
  const feeMeta = meta as MarginMeta;
  const othersReady = !!oRows && !!oMeta;
  const others = othersReady ? (oRows as RawRow[]) : [];
  const othersMeta = othersReady ? (oMeta as MarginMeta) : null;
  // 같은 트럭에 같이 실려 가므로 트럭비 % 는 두 묶음의 간선 매출을 합쳐서 정한다
  const days = mergeTrunkDays(feeMeta, othersMeta ?? undefined);
  const raw = rescaleTrunk([...(rows as RawRow[]), ...others], days);
  const all = raw.map(calcRow);

  /** 브랜드마다 해당하는 정산 종류 — 상품 하나라도 해당하면 그 브랜드도 해당 */
  const brandGroups: Record<string, Group[]> = {};
  for (const r of all)
    brandGroups[r.brand] = [...new Set([...(brandGroups[r.brand] ?? []), ...r.groups])];

  /** 간선 매장 id → 그 매장이 간선으로 받은 첫 상품 행의 브랜드 · 매장 묶음 · 손님 유형 */
  const trunkStores: MetaResponse['trunkStores'] = {};
  for (const r of raw)
    for (const t of [r.tr30, r.tr7])
      if (t)
        for (const id of Object.keys(t.sales))
          trunkStores[Number(id)] ??= {
            brand: r.brand,
            segment: segmentOf(r),
            customer: customerOf(r),
          };

  return {
    raw,
    all,
    meta: { ...feeMeta, trunk: { days } },
    feeMeta,
    othersMeta,
    othersReady,
    segments: makeSegments(all),
    brandGroups,
    trunkStores,
  };
}

const loadData = () => (dataCache ??= buildData());

/** 묶음 비교 — 필터와 상관없이 전체를 묶음 · 손님 유형으로 나눈다(합계에 넣는 줄만) */
function makeSegments(all: MarginRow[]): SegmentSummary[] {
  const make = (id: string, label: string, sub: boolean, rows: MarginRow[]): SegmentSummary => {
    let sales = 0;
    let sik = 0;
    let known = false;
    for (const r of rows)
      if (r.app30) {
        known = true;
        for (const [app, v] of Object.entries(r.app30)) {
          sales += v;
          if (app === '식자재쿡') sik += v;
        }
      }
    return {
      id,
      label,
      sub,
      totals: sumPeriod(
        rows.filter((r) => r.counted),
        'p30',
      ),
      sikjajaeShare: known && sales ? (sik / sales) * 100 : null,
      excluded: rows.filter((r) => !r.counted && !r.flags.includes('non_janghan')).length,
    };
  };
  const fee = all.filter((r) => segmentOf(r) === 'fee');
  const nofee = all.filter((r) => segmentOf(r) === 'nofee');
  const out = [make('fee', SEGMENT_LABEL.fee, false, fee)];
  if (nofee.length) {
    out.push(make('nofee', SEGMENT_LABEL.nofee, false, nofee));
    for (const c of ['contract', 'general', 'jangsung', 'app_buyer'] as const) {
      const rows = nofee.filter((r) => customerOf(r) === c);
      if (rows.length) out.push(make(c, CUSTOMER_LABEL[c], true, rows));
    }
    out.push(make('all', SEGMENT_LABEL.all, false, all));
  }
  return out;
}

interface Orders {
  orders: Record<string, OrderLine[]>;
  storeNames: Record<number, string>;
}

let ordersCache: Promise<Orders | null> | undefined;

/** orders · others-orders 를 합친다(행 key 가 겹치지 않는다) — orders 가 없으면 null */
async function buildOrders(): Promise<Orders | null> {
  const [fee, other] = await Promise.all([readFile('orders'), readFile('others-orders')]);
  if (!fee) return null;
  const orders = {
    ...(fee as OrdersFile).orders,
    ...((other as OrdersFile | undefined)?.orders ?? {}),
  };
  const storeNames: Record<number, string> = {};
  for (const list of Object.values(orders))
    for (const o of list) if (o.storeId != null) storeNames[o.storeId] = o.storeName;
  return { orders, storeNames };
}

const loadOrders = () => (ordersCache ??= buildOrders());

// ── 거르기 · 묶기 ───────────────────────────────────────────

/** 위 필터 카드 — 매장 묶음 · 손님 유형 · 정산 종류 · 브랜드 · 상품명/번호 */
function scopeOf(all: MarginRow[], f: MarginQuery) {
  const q = f.q.replace(/\s+/g, '');
  return all.filter(
    (r) =>
      (f.segment === 'all' || segmentOf(r) === f.segment) &&
      (f.customer === 'all' || customerOf(r) === f.customer) &&
      (f.group === 'all' || r.groups.includes(f.group)) &&
      (f.brand === 'all' || r.brand === f.brand) &&
      (!q || r.name.replace(/\s+/g, '').includes(q) || String(r.productId) === q),
  );
}

const sumOrNull = (vals: (number | null)[]) =>
  vals.some((v) => v == null) ? null : vals.reduce<number>((a, v) => a + (v ?? 0), 0);

/** 행 여러 개 → 표 한 줄 */
function toView(rows: MarginRow[], key: string): ViewRow {
  const main = [...rows].sort((a, b) => b.q30 - a.q30)[0];
  const quotes = new Set(rows.map((r) => r.quoteName));
  return {
    key,
    productId: main.productId,
    name: main.name,
    brand: main.brand,
    where: quotes.size === 1 ? main.quoteName : `견적서 ${quotes.size}개`,
    rows,
    main,
    q7: rows.reduce((a, r) => a + r.q7, 0),
    q30: rows.reduce((a, r) => a + r.q30, 0),
    net30: rows.reduce((a, r) => a + r.p30.net, 0),
    margin7: sumOrNull(rows.map((r) => r.p7.margin)),
    margin30: sumOrNull(rows.map((r) => r.p30.margin)),
    flags: [...new Set(rows.flatMap((r) => r.flags))],
  };
}

/** 확인 목록 원본 — 종류마다 행 */
function checkSource(scoped: MarginRow[], kind: CheckKind): MarginRow[] {
  const janghan = () => scoped.filter((r) => !r.flags.includes('non_janghan'));
  switch (kind) {
    case 'cost':
      return janghan().filter((r) => r.flags.includes('cost_missing'));
    case 'input':
      return janghan().filter((r) => r.flags.includes('cost_input'));
    case 'loss':
      return scoped.filter((r) => r.counted && r.flags.includes('loss'));
    case 'special':
      return janghan().filter((r) => r.flags.includes('zero_price') || r.flags.includes('special'));
    case 'non':
      return scoped.filter((r) => r.flags.includes('non_janghan'));
  }
}

/** 확인 목록 — 상품 하나로 묶고 정렬(loss 는 12월 순마진 오름차순, 나머지는 12월 순매출 내림차순) */
function checkRows(scoped: MarginRow[], kind: CheckKind): CheckRow[] {
  const m = new Map<number, MarginRow[]>();
  for (const r of checkSource(scoped, kind)) m.set(r.productId, [...(m.get(r.productId) ?? []), r]);
  const out = [...m].map(([pid, rs]): CheckRow => {
    const main = [...rs].sort((a, b) => b.q30 - a.q30)[0];
    const brands = [...new Set(rs.map((r) => r.brand))];
    return {
      key: String(pid),
      productId: pid,
      name: main.name,
      brands,
      partner: main.partnerName ?? '–',
      q30: rs.reduce((a, r) => a + r.q30, 0),
      net30: rs.reduce((a, r) => a + r.p30.net, 0),
      unitMargin: main.unit.margin,
      margin30: sumOrNull(rs.map((r) => r.p30.margin)),
      rows: rs,
      view: { ...toView(rs, `check|${kind}|${pid}`), brand: brands.join(' · ') },
    };
  });
  return kind === 'loss'
    ? out.sort((a, b) => (a.margin30 ?? 0) - (b.margin30 ?? 0))
    : out.sort((a, b) => b.net30 - a.net30);
}

const CHECK_KINDS: CheckKind[] = ['cost', 'input', 'loss', 'special', 'non'];

/** 품목별 마진 정렬 값 — 화면 DataTable 의 칸 key 와 같다. 모르는 값은 -Infinity */
const SORT_VALUE: Record<string, (r: ViewRow) => number> = {
  price: (r) => r.main.unit.price,
  minus: (r) => sumDeductions(r.main.unit.deductions),
  share: (r) => r.main.unit.share,
  cost: (r) => r.main.unit.cost ?? -Infinity,
  unitMargin: (r) => r.main.unit.margin ?? -Infinity,
  rate: (r) => r.main.unit.marginRate ?? -Infinity,
  q7: (r) => r.q7,
  q30: (r) => r.q30,
  margin7: (r) => r.margin7 ?? -Infinity,
  margin30: (r) => r.margin30 ?? -Infinity,
};

const visibleFlags = (r: ViewRow) => r.flags.filter((f) => !HIDDEN_FLAGS.includes(f));

/** 품목별 마진 — 정렬 · 거르기까지 끝낸 표(페이지만 바뀌면 다시 계산하지 않게 최근 몇 개를 기억한다) */
interface ProductTable {
  rows: ViewRow[];
  unfilteredTotal: number;
  flagOptions: ProductPage['flagOptions'];
}
const productCache = new Map<string, ProductTable>();

function productTable(all: MarginRow[], q: ProductQuery): ProductTable {
  const cacheKey = JSON.stringify([
    q.segment,
    q.customer,
    q.group,
    q.brand,
    q.q,
    q.byProduct,
    q.showExcluded,
    q.includeNonJanghan,
    q.sort,
    [...q.flags].sort(),
    q.flagMode,
  ]);
  const hit = productCache.get(cacheKey);
  if (hit) return hit;

  const source = scopeOf(all, q).filter(
    (r) =>
      r.counted ||
      (q.showExcluded && !r.flags.includes('non_janghan')) ||
      (q.includeNonJanghan && r.flags.includes('non_janghan')),
  );
  const groups = new Map<string, MarginRow[]>();
  for (const r of source) {
    const k = q.byProduct ? `${r.brand}|${r.productId}` : r.key;
    groups.set(k, [...(groups.get(k) ?? []), r]);
  }
  const table = [...groups].map(([k, rows]) => toView(rows, k));

  // 표시 거르기 목록 — 거르기 전 표 기준, 많은 순
  const n = new Map<Flag, number>();
  for (const r of table) for (const f of visibleFlags(r)) n.set(f, (n.get(f) ?? 0) + 1);
  const flagOptions = [...n]
    .map(([flag, count]) => ({ flag, count }))
    .sort((a, b) => b.count - a.count);

  // 표시 거르기 — 숨김 표시는 고를 수 없게 뺀다
  const sel = q.flags.filter((f) => !HIDDEN_FLAGS.includes(f));
  const filtered = sel.length
    ? table.filter((r) => {
        const has = visibleFlags(r).some((f) => sel.includes(f));
        return q.flagMode === 'none' ? !has : has;
      })
    : table;

  // 정렬 — 같은 값이면 key 로 순서를 고정한다(페이지를 넘겨도 줄이 섞이지 않게)
  const desc = q.sort.startsWith('-');
  const get = SORT_VALUE[q.sort.replace(/^-/, '')];
  const byKey = (a: ViewRow, b: ViewRow) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
  const rows = get
    ? [...filtered].sort((a, b) => {
        const va = get(a);
        const vb = get(b);
        if (va !== vb) return (va < vb ? -1 : 1) * (desc ? -1 : 1);
        return byKey(a, b);
      })
    : filtered;

  const out = { rows, unfilteredTotal: table.length, flagOptions };
  productCache.set(cacheKey, out);
  if (productCache.size > 20) productCache.delete(productCache.keys().next().value!);
  return out;
}

/** cursor(offset) · limit 으로 자른다 */
function paginate<T>(list: T[], p: PageParams) {
  const start = Math.max(0, p.cursor);
  const end = start + Math.max(1, p.limit);
  return {
    items: list.slice(start, end),
    nextCursor: end < list.length ? end : null,
    total: list.length,
  };
}

// ── API ─────────────────────────────────────────────────────

/** 처음 한 번 — 파일 유무 · meta · 묶음 비교 · 브랜드 정산 종류 · 간선 매장 */
export async function getMeta(): Promise<MetaResponse> {
  const [d, o] = await Promise.all([loadData(), loadOrders()]);
  return reply({
    missing: !d,
    othersReady: !!d?.othersReady,
    ordersReady: !!o,
    meta: d?.meta ?? null,
    feeMeta: d?.feeMeta ?? null,
    othersMeta: d?.othersMeta ?? null,
    segments: (d?.segments ?? []).map((s) => ({ ...s })),
    brandGroups: { ...(d?.brandGroups ?? {}) },
    trunkStores: { ...(d?.trunkStores ?? {}) },
    storeNames: { ...(o?.storeNames ?? {}) },
  });
}

/** 요약 — 위 필터 기준 */
export async function getSummary(q: MarginQuery): Promise<SummaryResponse> {
  const d = await loadData();
  const all = d?.all ?? [];
  const scoped = scopeOf(all, q);
  const counted = scoped.filter((r) => r.counted);

  const brandMap = new Map<string, MarginRow[]>();
  for (const r of scoped) brandMap.set(r.brand, [...(brandMap.get(r.brand) ?? []), r]);
  const brands: BrandSummary[] = [...brandMap].map(([brand, rows]) => ({
    brand,
    groups: rows[0].groups,
    totals: sumPeriod(
      rows.filter((r) => r.counted),
      'p30',
    ),
    loss: rows.filter((r) => r.counted && r.flags.includes('loss')).length,
    excluded: rows.filter((r) => !r.counted && !r.flags.includes('non_janghan')).length,
  }));
  brands.sort((a, b) => b.totals.margin - a.totals.margin);

  // 브랜드 고르기 목록 — 정산 종류 · 매장 묶음 · 손님 유형만 반영(브랜드 · 검색어는 반영하지 않는다)
  const brandGroups = d?.brandGroups ?? {};
  const inScope = new Set(
    all
      .filter(
        (r) =>
          (q.segment === 'all' || segmentOf(r) === q.segment) &&
          (q.customer === 'all' || customerOf(r) === q.customer),
      )
      .map((r) => r.brand),
  );
  const brandOptions = Object.keys(brandGroups)
    .filter((b) => inScope.has(b))
    .filter((b) => q.group === 'all' || brandGroups[b].includes(q.group))
    .sort((a, b) => a.localeCompare(b, 'ko'));

  const checkCounts = {} as Record<CheckKind, number>;
  let nonJanghanNet = 0;
  for (const kind of CHECK_KINDS) {
    const list = checkRows(scoped, kind);
    checkCounts[kind] = list.length;
    if (kind === 'non') nonJanghanNet = list.reduce((a, r) => a + r.net30, 0);
  }

  return reply({
    t30: sumPeriod(counted, 'p30'),
    t7: sumPeriod(counted, 'p7'),
    brands,
    brandOptions,
    checkCounts,
    nonJanghanNet,
    scopedCount: scoped.length,
    countedCount: counted.length,
  });
}

/** 품목별 마진 — 무한 스크롤 */
export async function getProducts(q: ProductQuery, p: PageParams): Promise<ProductPage> {
  const d = await loadData();
  const t = productTable(d?.all ?? [], q);
  return reply({
    ...paginate(t.rows, p),
    unfilteredTotal: t.unfilteredTotal,
    flagOptions: t.flagOptions.map((o) => ({ ...o })),
  });
}

/** 확인 목록 — 무한 스크롤 */
export async function getChecks(
  kind: CheckKind,
  q: MarginQuery,
  p: PageParams,
): Promise<CheckPage> {
  const d = await loadData();
  return reply(paginate(checkRows(scopeOf(d?.all ?? [], q), kind), p));
}

/** 주문 건수 — 주문번호가 가려진 줄은 매장 · 주문일로 한 주문을 어림한다(판매 줄만) */
function countOrders(lines: OrderLine[]): Record<string, number> {
  const m = new Map<string, Set<string>>();
  for (const o of lines) {
    if (o.type !== 'sale') continue;
    if (!m.has(o.app)) m.set(o.app, new Set());
    m.get(o.app)!.add(o.orderNo ?? `${o.storeName}|${o.date}`);
  }
  return Object.fromEntries([...m].map(([app, nos]) => [app, nos.size]));
}

/** 검색용 — 띄어쓰기 · 하이픈을 빼고 소문자로 */
const norm = (v: string) => v.replace(/[\s-]/g, '').toLowerCase();

/** 상품 상세 주문 내역 — 쪽 번호로 넘긴다(cursor = (쪽 − 1) × limit) */
export async function getOrders(q: OrderQuery, p: PageParams): Promise<OrderPage> {
  const o = await loadOrders();
  if (!o)
    return reply({
      items: [],
      nextCursor: null,
      total: 0,
      missing: true,
      appNames: [],
      searchedAppOrders: {},
      appOrders: {},
      net: 0,
    });

  // 최근 주문부터 — 환불은 환불일 기준, 같은 날이면 주문번호 · 줄 id 순으로 고정
  const all = [...new Set(q.rowKeys)].flatMap((k) => o.orders[k] ?? []);
  const day = (x: OrderLine) => x.refundDate ?? x.date;
  all.sort(
    (a, b) =>
      day(b).localeCompare(day(a)) ||
      (b.orderNo ?? '').localeCompare(a.orderNo ?? '') ||
      a.id.localeCompare(b.id),
  );

  const query = norm(q.q);
  const searched = query
    ? all.filter((x) => norm(x.storeName).includes(query) || norm(x.orderNo ?? '').includes(query))
    : all;
  const lines = q.app === 'all' ? searched : searched.filter((x) => x.app === q.app);

  return reply({
    ...paginate(lines, p),
    missing: false,
    appNames: [...new Set(all.map((x) => x.app))].sort((a, b) => a.localeCompare(b, 'ko')),
    searchedAppOrders: countOrders(searched),
    appOrders: countOrders(lines),
    net: lines.reduce((s, x) => s + (x.type === 'refund' ? -x.refund : x.sales), 0),
  });
}
