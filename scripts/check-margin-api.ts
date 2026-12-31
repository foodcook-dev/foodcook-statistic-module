// 장한 마진 목업 API 확인 — npx tsx --tsconfig tsconfig.app.json scripts/check-margin-api.ts
// src/janghan-margin/api/mock-api.ts 가 계약(api/types.ts)대로 거르기 · 정렬 · 페이지 나누기를 하는지 본다.
// tsx 에는 import.meta.glob 이 없어 mock/*.json 을 fs 로 읽어 넣는다(실데이터 JSON 이 없으면 건너뛴다).
import { existsSync, readFileSync } from 'node:fs';
import { register } from 'node:module';
import type { MockFile } from '../src/janghan-margin/api/mock-api';
import type {
  CheckKind,
  MarginQuery,
  Page,
  PageParams,
  ProductQuery,
  ViewRow,
} from '../src/janghan-margin/api/types';
import { HIDDEN_FLAGS } from '../src/janghan-margin/api/types';
import {
  calcRow,
  mergeTrunkDays,
  rescaleTrunk,
  sumPeriod,
} from '../src/janghan-margin/libs/margin-calc';
import type { MarginMeta, OrderLine, RawRow } from '../src/janghan-margin/types';

// config/labels.ts 는 import.meta.env.BASE_URL 을 읽는데 tsx 에는 import.meta.env 가 없다 —
// 이 스크립트에서만 labels.ts 를 읽을 때 그 자리를 { BASE_URL: '/' } 로 바꿔 넣는다(원본 파일은 그대로)
register(
  'data:text/javascript,' +
    encodeURIComponent(`export async function load(url, ctx, next) {
  const r = await next(url, ctx);
  if (url.includes('/janghan-margin/config/labels') && r.source != null)
    return { ...r, source: String(r.source).replaceAll('import.meta.env', '({ BASE_URL: "/" })') };
  return r;
}`),
);
// 위 등록이 끝난 뒤에 읽어야 해서 동적 import 로 부른다
const { __setLoaderForTest, getChecks, getMeta, getOrders, getProducts, getSummary } = await import(
  '../src/janghan-margin/api/mock-api'
);

const dir = 'src/janghan-margin/mock/';
const path = (name: MockFile) => `${dir}${name}.json`;

if (!existsSync(path('rows')) || !existsSync(path('meta'))) {
  console.log('참고: mock/rows.json · meta.json 이 없어 목업 API 확인을 건너뜁니다');
  process.exit(0);
}

let failed = 0;
function eq(name: string, got: unknown, want: unknown) {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) failed += 1;
  console.log(
    `${ok ? '✓' : '✗'} ${name}: ${JSON.stringify(got)}${ok ? '' : ` (기대 ${JSON.stringify(want)})`}`,
  );
}

const read = (name: MockFile) =>
  existsSync(path(name)) ? JSON.parse(readFileSync(path(name), 'utf8')) : undefined;
__setLoaderForTest(async (name) => read(name));

/** 무한 스크롤처럼 nextCursor 가 null 이 될 때까지 이어 붙인다 */
async function drain<P extends Page<unknown>>(
  fetch: (p: PageParams) => Promise<P>,
  limit = 37,
): Promise<{ items: P['items']; first: P; pages: number }> {
  let cursor: number | null = 0;
  const items: P['items'] = [];
  let first: P | undefined;
  let pages = 0;
  while (cursor != null) {
    const page: P = await fetch({ cursor, limit });
    first ??= page;
    items.push(...page.items);
    cursor = page.nextCursor;
    pages += 1;
    if (pages > 100000) throw new Error('nextCursor 가 끝나지 않습니다');
  }
  return { items, first: first!, pages };
}

const BASE: MarginQuery = { segment: 'fee', customer: 'all', group: 'all', brand: 'all', q: '' };
const PRODUCT: ProductQuery = {
  ...BASE,
  byProduct: true,
  showExcluded: false,
  includeNonJanghan: false,
  sort: '-margin30',
  flags: [],
  flagMode: 'any',
};

// 1. meta
const meta = await getMeta();
eq('meta missing 아님', meta.missing, false);
const othersReady = existsSync(path('others-rows')) && existsSync(path('others-meta'));
eq('othersReady = others 파일 유무', meta.othersReady, othersReady);
eq('ordersReady = orders 파일 유무', meta.ordersReady, existsSync(path('orders')));
console.log(
  `참고: 묶음 ${meta.segments.map((s) => s.id).join(' · ')} · 간선 매장 ${Object.keys(meta.trunkStores).length}곳 · 매장 이름 ${Object.keys(meta.storeNames).length}곳`,
);

// 2. 요약 — 기존 계산(useMarginData 와 같은 load → calcRow)과 같은지
const feeRows = read('rows') as RawRow[];
const oRows = othersReady ? (read('others-rows') as RawRow[]) : [];
const days = mergeTrunkDays(
  read('meta') as MarginMeta,
  othersReady ? (read('others-meta') as MarginMeta) : undefined,
);
const all = rescaleTrunk([...feeRows, ...oRows], days).map(calcRow);
const want = (pred: (r: (typeof all)[number]) => boolean) =>
  sumPeriod(
    all.filter((r) => r.counted && pred(r)),
    'p30',
  ).margin;

const sFee = await getSummary(BASE);
eq(
  '수수료 있는 매장 12월 순마진 = 기존 계산',
  sFee.t30.margin,
  want((r) => (r.segment ?? 'fee') === 'fee'),
);
console.log(
  `참고: 수수료 있는 매장 12월 순마진 ${sFee.t30.margin.toLocaleString()}원(지금 값 22,819,920원)`,
);
eq(
  '브랜드별 순마진 합 = 전체',
  Math.round(sFee.brands.reduce((a, b) => a + b.totals.margin, 0)),
  Math.round(sFee.t30.margin),
);
eq(
  '브랜드별 순마진 내림차순',
  sFee.brands.every((b, i, arr) => i === 0 || arr[i - 1].totals.margin >= b.totals.margin),
  true,
);
eq(
  '브랜드 고르기 가나다순',
  sFee.brandOptions,
  [...sFee.brandOptions].sort((a, b) => a.localeCompare(b, 'ko')),
);
eq('countedCount ≤ scopedCount', sFee.countedCount <= sFee.scopedCount, true);

if (othersReady) {
  const sNo = await getSummary({ ...BASE, segment: 'nofee' });
  const sAll = await getSummary({ ...BASE, segment: 'all' });
  eq(
    '수수료 없는 매장 12월 순마진 = 기존 계산',
    sNo.t30.margin,
    want((r) => r.segment === 'nofee'),
  );
  eq(
    '전체 12월 순마진 = 기존 계산',
    sAll.t30.margin,
    want(() => true),
  );
  console.log(
    `참고: 수수료 없는 매장 ${sNo.t30.margin.toLocaleString()}원(지금 값 29,119,750원) · 전체 ${sAll.t30.margin.toLocaleString()}원(지금 값 51,939,670원)`,
  );
  eq(
    '전체 = 있는 매장 + 없는 매장',
    Math.round(sAll.t30.margin),
    Math.round(sFee.t30.margin + sNo.t30.margin),
  );
  const sContract = await getSummary({ ...BASE, segment: 'nofee', customer: 'contract' });
  eq(
    '손님 유형(계약 프랜차이즈) 거르기 = 기존 계산',
    sContract.t30.margin,
    want((r) => r.segment === 'nofee' && r.customerType === 'contract'),
  );
  eq(
    '묶음 비교 fee · nofee · all 순마진 = 요약',
    ['fee', 'nofee', 'all'].map((id) => meta.segments.find((s) => s.id === id)?.totals.margin),
    [sFee.t30.margin, sNo.t30.margin, sAll.t30.margin],
  );
} else {
  console.log('참고: others-*.json 이 없어 수수료 없는 매장 확인은 건너뜁니다');
}

// 정산 종류 · 브랜드 · 검색 거르기
const brand = sFee.brands[0]?.brand;
if (brand) {
  const sB = await getSummary({ ...BASE, brand });
  eq(`브랜드(${brand}) 거르기 = 브랜드별 줄`, sB.t30.margin, sFee.brands[0].totals.margin);
}
const sLog = await getSummary({ ...BASE, group: 'logistics' });
eq(
  '정산 종류(물류수수료) 거르기 = 기존 계산',
  sLog.t30.margin,
  want((r) => (r.segment ?? 'fee') === 'fee' && r.groups.includes('logistics')),
);
const sample = all.find((r) => r.counted && (r.segment ?? 'fee') === 'fee')!;
const sNum = await getSummary({ ...BASE, q: String(sample.productId) });
eq(
  `상품번호 검색(#${sample.productId}) — 그 상품만`,
  sNum.scopedCount,
  all.filter((r) => (r.segment ?? 'fee') === 'fee' && r.productId === sample.productId).length,
);

// 3. 품목별 마진 — 끝까지 이어 붙이기 · key 중복 · 정렬 · 표시 거르기
async function checkProducts(label: string, q: ProductQuery) {
  const { items, first } = await drain((p) => getProducts(q, p));
  eq(`${label} 이어 붙인 수 = total`, items.length, first.total);
  eq(`${label} key 중복 없음`, new Set(items.map((r) => r.key)).size, items.length);
  return { items, first };
}

const p1 = await checkProducts('품목(-margin30)', PRODUCT);
eq('거르기 없으면 total = unfilteredTotal', p1.first.total, p1.first.unfilteredTotal);
const m30 = (r: ViewRow) => r.margin30 ?? -Infinity;
eq(
  '12월 순마진 내림차순',
  p1.items.every((r, i, arr) => i === 0 || m30(arr[i - 1]) >= m30(r)),
  true,
);
eq(
  '표시 목록 많은 순 · 숨김 표시 없음',
  p1.first.flagOptions.every(
    (o, i, arr) => (i === 0 || arr[i - 1].count >= o.count) && !HIDDEN_FLAGS.includes(o.flag),
  ),
  true,
);
eq(
  '품목 12월 순마진 합 = 요약',
  Math.round(p1.items.reduce((a, r) => a + (r.margin30 ?? 0), 0)),
  Math.round(sFee.t30.margin),
);

const p2 = await checkProducts('품목(q30 오름차순)', { ...PRODUCT, sort: 'q30' });
eq(
  '12월 수량 오름차순',
  p2.items.every((r, i, arr) => i === 0 || arr[i - 1].q30 <= r.q30),
  true,
);
eq(
  '정렬만 바꾸면 같은 줄',
  p2.items
    .map((r) => r.key)
    .sort()
    .join('\n') ===
    p1.items
      .map((r) => r.key)
      .sort()
      .join('\n'),
  true,
);

const pSplit = await checkProducts('품목(견적서별)', { ...PRODUCT, byProduct: false });
eq('견적서별 줄 수 = 합계에 넣는 행 수', pSplit.first.total, sFee.countedCount);

const pWide = await checkProducts('품목(장한 외 · 제외 상품도)', {
  ...PRODUCT,
  showExcluded: true,
  includeNonJanghan: true,
});
eq('넓히면 줄이 늘거나 같음', pWide.first.total >= p1.first.total, true);

const flag = pWide.first.flagOptions[0]?.flag;
if (flag) {
  const count = pWide.first.flagOptions[0].count;
  const any = await checkProducts(`표시 any(${flag})`, {
    ...PRODUCT,
    showExcluded: true,
    includeNonJanghan: true,
    flags: [flag],
  });
  const none = await checkProducts(`표시 none(${flag})`, {
    ...PRODUCT,
    showExcluded: true,
    includeNonJanghan: true,
    flags: [flag],
    flagMode: 'none',
  });
  eq(`표시 any 수 = 표시 목록 수(${flag})`, any.first.total, count);
  eq(
    'any 는 모두 그 표시',
    any.items.every((r) => r.flags.includes(flag)),
    true,
  );
  eq(
    'none 은 그 표시 없음',
    none.items.every((r) => !r.flags.includes(flag)),
    true,
  );
  eq('any + none = 거르기 전', any.first.total + none.first.total, pWide.first.unfilteredTotal);
  eq('거르기 전 수는 그대로', any.first.unfilteredTotal, pWide.first.unfilteredTotal);
  const hidden = await getProducts(
    { ...PRODUCT, flags: [...HIDDEN_FLAGS] },
    { cursor: 0, limit: 1 },
  );
  eq('숨김 표시만 고르면 거르지 않음', hidden.total, p1.first.total);
}

// 캐시가 호출자 때문에 깨지지 않는지 — 받은 배열을 뒤집어도 다음 응답은 그대로
const pa = await getProducts(PRODUCT, { cursor: 0, limit: 5 });
const keys = pa.items.map((r) => r.key);
pa.items.reverse();
const pb = await getProducts(PRODUCT, { cursor: 0, limit: 5 });
eq(
  '응답 배열을 바꿔도 캐시 그대로',
  pb.items.map((r) => r.key),
  keys,
);

// 4. 확인 목록 — 페이지 합 = checkCounts · 정렬 · view key
const scopes: [string, MarginQuery][] = [['수수료 있는 매장', BASE]];
if (othersReady) scopes.push(['전체', { ...BASE, segment: 'all' }]);
for (const [label, q] of scopes) {
  const s = await getSummary(q);
  let nonNet = 0;
  for (const kind of ['cost', 'input', 'loss', 'special', 'non'] as CheckKind[]) {
    const { items } = await drain((p) => getChecks(kind, q, p), 13);
    eq(`${label} 확인 목록 ${kind} 페이지 합 = checkCounts`, items.length, s.checkCounts[kind]);
    if (kind === 'non') nonNet = items.reduce((a, r) => a + r.net30, 0);
    const sorted =
      kind === 'loss'
        ? items.every((r, i, arr) => i === 0 || (arr[i - 1].margin30 ?? 0) <= (r.margin30 ?? 0))
        : items.every((r, i, arr) => i === 0 || arr[i - 1].net30 >= r.net30);
    const viewOk = items.every(
      (r) => r.view.key === `check|${kind}|${r.productId}` && r.view.brand === r.brands.join(' · '),
    );
    if (!sorted || !viewOk) eq(`${label} ${kind} 정렬 · view`, [sorted, viewOk], [true, true]);
  }
  eq(`${label} 장한 외 순매출 = non 목록 합`, s.nonJanghanNet, nonNet);
}

// 5. 주문 내역 — 페이지 합 = total · 앱 거르기 · net
if (!meta.ordersReady) {
  console.log('참고: orders.json 이 없어 주문 내역 확인은 건너뜁니다');
  const o = await getOrders({ rowKeys: ['x'], q: '', app: 'all' }, { cursor: 0, limit: 10 });
  eq('orders 없으면 missing', o.missing, true);
} else {
  const fee = read('orders') as { orders: Record<string, OrderLine[]> };
  const other = read('others-orders') as { orders: Record<string, OrderLine[]> } | undefined;
  const orders = { ...fee.orders, ...(other?.orders ?? {}) };
  // 주문이 많고 앱이 두 개인 상품 하나 — 행 여러 개를 합친다
  const target =
    p1.items
      .filter(
        (v) => new Set(v.rows.flatMap((r) => (orders[r.key] ?? []).map((o) => o.app))).size > 1,
      )
      .sort((a, b) => b.rows.length - a.rows.length)[0] ?? p1.items[0];
  const rowKeys = target.rows.map((r) => r.key);
  const lines = rowKeys.flatMap((k) => orders[k] ?? []);
  const net = (ls: OrderLine[]) =>
    ls.reduce((s, o) => s + (o.type === 'refund' ? -o.refund : o.sales), 0);
  const fetchAll = (q: string, app: string) => drain((p) => getOrders({ rowKeys, q, app }, p), 50);

  const oAll = await fetchAll('', 'all');
  console.log(
    `참고: 주문 확인 상품 #${target.productId} ${target.name} · 행 ${rowKeys.length}개 · 주문 줄 ${lines.length}`,
  );
  eq(
    '주문 페이지 합 = total = 원본 줄 수',
    [oAll.items.length, oAll.first.total],
    [lines.length, lines.length],
  );
  eq('주문 id 중복 없음', new Set(oAll.items.map((o) => o.id)).size, oAll.items.length);
  const day = (o: OrderLine) => o.refundDate ?? o.date;
  eq(
    '최근 주문부터',
    oAll.items.every((o, i, arr) => i === 0 || day(arr[i - 1]) >= day(o)),
    true,
  );
  eq('net = 판매 − 환불', oAll.first.net, net(lines));
  eq(
    '앱 이름 = 원본',
    oAll.first.appNames,
    [...new Set(lines.map((o) => o.app))].sort((a, b) => a.localeCompare(b, 'ko')),
  );
  let appSum = 0;
  for (const app of oAll.first.appNames) {
    const oa = await fetchAll('', app);
    eq(`앱(${app}) 거르기 줄 수`, oa.items.length, lines.filter((o) => o.app === app).length);
    eq(`앱(${app}) net`, oa.first.net, net(lines.filter((o) => o.app === app)));
    eq(
      `앱(${app}) 검색 건수는 앱과 상관없음`,
      oa.first.searchedAppOrders,
      oAll.first.searchedAppOrders,
    );
    eq(
      `앱(${app}) appOrders 는 그 앱만`,
      Object.keys(oa.first.appOrders).every((a) => a === app),
      true,
    );
    appSum += oa.items.length;
  }
  eq('앱별 줄 수 합 = 전체', appSum, lines.length);

  // 매장명 검색 — 줄이 가장 적은 매장 이름(앞뒤 공백을 붙여도 같아야 한다)
  const byStore = new Map<string, number>();
  for (const o of lines) byStore.set(o.storeName, (byStore.get(o.storeName) ?? 0) + 1);
  const store = [...byStore].sort((a, b) => a[1] - b[1])[0]?.[0];
  if (store) {
    const norm = (v: string) => v.replace(/[\s-]/g, '').toLowerCase();
    const os = await fetchAll(` ${store} `, 'all');
    const wantLines = lines.filter(
      (o) => norm(o.storeName).includes(norm(store)) || norm(o.orderNo ?? '').includes(norm(store)),
    );
    eq(`매장명 검색("${store}") 줄 수`, os.items.length, wantLines.length);
    eq('매장명 검색 net', os.first.net, net(wantLines));
    eq('검색 후 appNames 는 그대로', os.first.appNames, oAll.first.appNames);
  }
  // 주문번호 일부 검색
  const no = lines.find((o) => o.orderNo)?.orderNo;
  if (no) {
    const part = no.slice(-8);
    const on = await fetchAll(part, 'all');
    eq(
      `주문번호 일부 검색("${part}") 줄 수`,
      on.items.length,
      lines.filter((o) => (o.orderNo ?? '').includes(part) || o.storeName.includes(part)).length,
    );
  }
}

// 6. 파일이 없을 때 — rows/meta 없으면 missing · 빈 결과, others 없으면 othersReady false
{
  __setLoaderForTest(async () => undefined);
  const m = await getMeta();
  const s = await getSummary(BASE);
  const p = await getProducts(PRODUCT, { cursor: 0, limit: 10 });
  const c = await getChecks('loss', BASE, { cursor: 0, limit: 10 });
  const o = await getOrders({ rowKeys: ['x'], q: '', app: 'all' }, { cursor: 0, limit: 10 });
  eq(
    '파일 없음 — missing · othersReady · ordersReady',
    [m.missing, m.othersReady, m.ordersReady],
    [true, false, false],
  );
  eq(
    '파일 없음 — 빈 결과',
    [s.scopedCount, s.t30.margin, p.total, p.nextCursor, c.total, o.missing],
    [0, 0, 0, null, 0, true],
  );
  __setLoaderForTest(async (name) => (name.startsWith('others') ? undefined : read(name)));
  const m2 = await getMeta();
  const s2 = await getSummary(BASE);
  eq(
    'others 없음 — othersReady false · 묶음 fee 하나',
    [m2.othersReady, m2.segments.length],
    [false, 1],
  );
  eq(
    'others 없음 — 수수료 있는 매장 순마진은 간선 합치기 전 값',
    s2.t30.margin,
    sumPeriod(
      rescaleTrunk(feeRows, mergeTrunkDays(read('meta') as MarginMeta))
        .map(calcRow)
        .filter((r) => r.counted),
      'p30',
    ).margin,
  );
}

console.log(failed ? `\n✗ ${failed}개 틀림` : '\n✓ 모두 맞음');
process.exit(failed ? 1 : 0);
