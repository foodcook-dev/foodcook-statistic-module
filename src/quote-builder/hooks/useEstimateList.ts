// ① 견적서 고르기 — 목록 조회 · 검색 · 상태 / 판매파트너 필터 · 정렬 · 페이지
// 필터는 zustand 에 둔다: 견적서를 열었다가 "다른 견적서"로 돌아와도 보던 목록 그대로.
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { create } from 'zustand';
// 직원1 데이터와 합칠 때 '../api/mock-api' · '../types' 로 바꾼다(견적서 목록 import 는 여기와 config/labels.ts 두 곳)
import {
  listEstimates,
  type EstimateStatus,
  type EstimateSummary,
} from '../api/estimate-list.stub';
import { ESTIMATE_STATUS } from '../config/labels';

export type { EstimateStatus, EstimateSummary, ProductType } from '../api/estimate-list.stub';

export type StatusFilter = EstimateStatus | 'all';
/** 판매파트너 필터 — ALL 전체 · NO_PARTNER 파트너 없음 */
export const ALL_PARTNER = '__all__';
export const NO_PARTNER = '__none__';

interface ListState {
  keyword: string;
  status: StatusFilter;
  partner: string;
  /** "key" 오름차순 · "-key" 내림차순 · "" 없음 */
  sort: string;
  page: number;
  size: number;
  set: (patch: Partial<Omit<ListState, 'set'>>) => void;
}

export const useEstimateListState = create<ListState>((set) => ({
  keyword: '',
  status: '계약-적용중',
  partner: ALL_PARTNER,
  sort: '-estimatedAt',
  page: 1,
  size: 50,
  // 필터 · 정렬 · 크기가 바뀌면 1쪽으로
  set: (patch) => set((s) => ({ ...s, ...patch, page: patch.page ?? 1 })),
}));

const STATUS_ORDER = Object.keys(ESTIMATE_STATUS) as EstimateStatus[];

const SORT_VALUE: Record<string, (r: EstimateSummary) => string | number | null> = {
  franchise: (r) => r.franchise,
  status: (r) => STATUS_ORDER.indexOf(r.status),
  period: (r) => r.endDate,
  lines: (r) => r.lineCount,
  avgDiscount: (r) => r.avgDiscountRate,
  stores: (r) => r.storeCount,
  estimatedAt: (r) => r.estimatedAt,
};

export function useEstimateList() {
  const q = useQuery({ queryKey: ['qb', 'estimates'], queryFn: listEstimates });
  const st = useEstimateListState();
  const all = q.data;

  /** 검색 · 판매파트너까지 거른 행 — 상태 탭 건수는 이 기준 */
  const base = useMemo(() => {
    if (!all) return undefined;
    const k = st.keyword.trim().replace(/^#/, '');
    return all.filter((r) => {
      if (k && !r.franchise.includes(k) && String(r.id) !== k) return false;
      if (st.partner === NO_PARTNER) return r.partners.length === 0;
      if (st.partner !== ALL_PARTNER && !r.partners.includes(st.partner)) return false;
      return true;
    });
  }, [all, st.keyword, st.partner]);

  const statusCounts = useMemo(() => {
    const c = Object.fromEntries(STATUS_ORDER.map((s) => [s, 0])) as Record<EstimateStatus, number>;
    base?.forEach((r) => (c[r.status] += 1));
    return c;
  }, [base]);

  const filtered = useMemo(() => {
    if (!base) return undefined;
    const rows = st.status === 'all' ? [...base] : base.filter((r) => r.status === st.status);
    if (!st.sort) return rows;
    const desc = st.sort.startsWith('-');
    const get = SORT_VALUE[desc ? st.sort.slice(1) : st.sort];
    if (!get) return rows;
    return rows.sort((a, b) => {
      const x = get(a);
      const y = get(b);
      if (x == null && y == null) return 0;
      if (x == null) return 1; // 빈 값은 늘 아래로
      if (y == null) return -1;
      const c = typeof x === 'string' ? x.localeCompare(String(y), 'ko') : x - (y as number);
      return desc ? -c : c;
    });
  }, [base, st.status, st.sort]);

  const partnerOptions = useMemo(() => {
    const n = new Map<string, number>();
    let none = 0;
    all?.forEach((r) => {
      if (!r.partners.length) none += 1;
      r.partners.forEach((p) => n.set(p, (n.get(p) ?? 0) + 1));
    });
    return [
      { value: ALL_PARTNER, label: '판매파트너 전체' },
      ...[...n.entries()]
        .sort((a, b) => a[0].localeCompare(b[0], 'ko'))
        .map(([p, c]) => ({ value: p, label: p, hint: `${c}건` })),
      ...(none ? [{ value: NO_PARTNER, label: '판매파트너 없음', hint: `${none}건` }] : []),
    ];
  }, [all]);

  // 필터로 줄어 지금 쪽이 비면 마지막 쪽을 보여 준다
  const total = filtered?.length ?? 0;
  const lastPage = Math.max(1, Math.ceil(total / st.size));
  const page = Math.min(st.page, lastPage);
  const pageRows = filtered?.slice((page - 1) * st.size, page * st.size);

  return {
    query: q,
    state: st,
    page,
    total,
    allCount: base?.length ?? 0,
    statusCounts,
    partnerOptions,
    rows: pageRows,
  };
}
