// 목데이터를 불러와 계산하고, 필터 · 합계 · 브랜드별 · 확인 목록을 만든다
// 나중에 API 로 바꿀 때는 load() 만 바꾸면 된다
import { useEffect, useMemo, useState } from 'react';
import { calcRow, sumPeriod, type Totals } from '../libs/margin-calc';
import type { Flag, Group, MarginMeta, MarginRow, RawRow } from '../types';

export interface Filters {
  group: 'all' | Group;
  brand: string;
  q: string;
  /** 장한 외 파트너사 상품도 표에 보이기 */
  includeNonJanghan: boolean;
  /** 합계에서 빠지는 상품(매입가 없음 · 별도 규칙)도 표에 보이기 */
  showExcluded: boolean;
  /** true 면 견적서 · 가맹/직영 · 카드결제로 나뉜 줄을 상품 하나로 합친다(화면 토글은 반대로 "견적서별로 나눠 보기") */
  byProduct: boolean;
}

export const DEFAULT_FILTERS: Filters = {
  group: 'all',
  brand: 'all',
  q: '',
  includeNonJanghan: false,
  showExcluded: false,
  byProduct: true,
};

/** 표 한 줄 — 상품 하나로 묶었거나(byProduct) 견적서별 한 줄 */
export interface ViewRow {
  key: string;
  productId: number;
  name: string;
  brand: string;
  /** 견적서 이름 또는 "견적서 N개" */
  where: string;
  rows: MarginRow[];
  /** 1개당 — 묶었으면 판매량이 가장 많은 줄 기준 */
  main: MarginRow;
  q7: number;
  q30: number;
  net30: number;
  margin7: number | null;
  margin30: number | null;
  flags: Flag[];
}

export interface BrandSummary {
  brand: string;
  groups: Group[];
  totals: Totals;
  loss: number;
  excluded: number;
}

// 목데이터(mock/*.json)는 git 에 올리지 않는다 — 파일이 없으면 빈 객체가 되어 빌드가 깨지지 않고 "missing" 이 된다
const rowFiles = import.meta.glob<{ default: unknown }>('../mock/rows.json');
const metaFiles = import.meta.glob<{ default: unknown }>('../mock/meta.json');
const rowLoader = Object.values(rowFiles)[0];
const metaLoader = Object.values(metaFiles)[0];
/** rows.json · meta.json 이 둘 다 있어야 화면을 그린다 */
export const MOCK_MISSING = !rowLoader || !metaLoader;

async function load() {
  if (!rowLoader || !metaLoader) throw new Error('mock missing');
  const [rows, meta] = await Promise.all([rowLoader(), metaLoader()]);
  return { rows: rows.default as RawRow[], meta: meta.default as MarginMeta };
}

const sumOrNull = (vals: (number | null)[]) =>
  vals.some((v) => v == null) ? null : vals.reduce<number>((a, v) => a + (v ?? 0), 0);

export function toView(rows: MarginRow[], key: string): ViewRow {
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

export function useMarginData(filters: Filters) {
  const [data, setData] = useState<{ rows: RawRow[]; meta: MarginMeta }>();
  const [error, setError] = useState<unknown>();
  useEffect(() => {
    if (MOCK_MISSING) return;
    load().then(setData, setError);
  }, []);

  const all = useMemo(() => data?.rows.map(calcRow), [data]);

  /** 합계에 넣는 줄(장한 · 매입가 있음 · 별도 규칙 아님) 중 필터에 맞는 것 */
  const result = useMemo(() => {
    if (!all) return undefined;
    const q = filters.q.replace(/\s+/g, '');
    const match = (r: MarginRow) =>
      (filters.group === 'all' || r.groups.includes(filters.group)) &&
      (filters.brand === 'all' || r.brand === filters.brand) &&
      (!q || r.name.replace(/\s+/g, '').includes(q) || String(r.productId) === q);
    const scoped = all.filter(match);
    const counted = scoped.filter((r) => r.counted);

    const tableSource = scoped.filter(
      (r) =>
        r.counted ||
        (filters.showExcluded && !r.flags.includes('non_janghan')) ||
        (filters.includeNonJanghan && r.flags.includes('non_janghan')),
    );
    const groups = new Map<string, MarginRow[]>();
    for (const r of tableSource) {
      const k = filters.byProduct ? `${r.brand}|${r.productId}` : r.key;
      groups.set(k, [...(groups.get(k) ?? []), r]);
    }
    const table = [...groups].map(([k, rows]) => toView(rows, k));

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

    const janghan = scoped.filter((r) => !r.flags.includes('non_janghan'));
    return {
      t30: sumPeriod(counted, 'p30'),
      t7: sumPeriod(counted, 'p7'),
      table,
      brands,
      check: {
        costMissing: janghan.filter((r) => r.flags.includes('cost_missing')),
        costInput: janghan.filter((r) => r.flags.includes('cost_input')),
        loss: counted.filter((r) => r.flags.includes('loss')),
        special: janghan.filter(
          (r) => r.flags.includes('zero_price') || r.flags.includes('special'),
        ),
        nonJanghan: scoped.filter((r) => r.flags.includes('non_janghan')),
      },
      scopedCount: scoped.length,
      countedCount: counted.length,
    };
  }, [all, filters]);

  /** 간선 매장 id → 브랜드 — 그 매장이 간선으로 받은 상품 행의 브랜드(견적서 브랜드). 간선비를 브랜드로 거를 때 쓴다 */
  const trunkStoreBrand = useMemo(() => {
    const m: Record<number, string> = {};
    for (const r of data?.rows ?? [])
      for (const t of [r.tr30, r.tr7])
        if (t) for (const id of Object.keys(t.sales)) m[Number(id)] ??= r.brand;
    return m;
  }, [data]);

  /** 브랜드마다 해당하는 정산 종류(물류수수료 · 매출장려금 · 정성유통) — 상품 하나라도 해당하면 그 브랜드도 해당 */
  const brandGroups = useMemo(() => {
    const m: Record<string, Group[]> = {};
    for (const r of all ?? []) m[r.brand] = [...new Set([...(m[r.brand] ?? []), ...r.groups])];
    return m;
  }, [all]);

  /** 브랜드 고르기 목록 — 정산 종류를 고르면 그 종류에 해당하는 브랜드만 */
  const brandOptions = useMemo(
    () =>
      Object.keys(brandGroups)
        .filter((b) => filters.group === 'all' || brandGroups[b].includes(filters.group))
        .sort((a, b) => a.localeCompare(b, 'ko')),
    [brandGroups, filters.group],
  );

  return {
    meta: data?.meta,
    all,
    missing: MOCK_MISSING,
    loading: !MOCK_MISSING && !data && !error,
    error,
    result,
    brandOptions,
    brandGroups,
    trunkStoreBrand,
  };
}

export type MarginResult = NonNullable<ReturnType<typeof useMarginData>['result']>;
