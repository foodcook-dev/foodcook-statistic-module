// 품목별 마진 표 상태 — 정렬 · 표시(뱃지) 거르기를 들고 서버(getProducts)에 같이 보낸다
// 페이지에서 부르고 표(ProductMarginTable)에 넘긴다 — 시안 B 탭 개수도 같은 응답에서 읽는다
import { useMemo, useState } from 'react';
import type { MarginQuery, ProductQuery, ViewRow } from '../api/types';
import type { FlagSel } from '../components/FlagFilter';
import { useProductPages } from './queries';
import type { TableOptions } from './useMarginFilters';

export function useProductTable(query: MarginQuery, options: TableOptions, enabled = true) {
  const [sort, setSort] = useState('-margin30');
  const [flagSel, setFlagSel] = useState<FlagSel>({ selected: [], mode: 'any' });

  const q = useMemo<ProductQuery>(
    () => ({ ...query, ...options, sort, flags: flagSel.selected, flagMode: flagSel.mode }),
    [query, options, sort, flagSel],
  );
  const pages = useProductPages(q, enabled);
  const first = pages.data?.pages[0];
  const rows = useMemo<ViewRow[] | undefined>(
    () => pages.data?.pages.flatMap((p) => p.items),
    [pages.data],
  );

  return {
    /** 서버에 보낸 요청 — 바뀌면 표 스크롤을 맨 위로 */
    query: q,
    sort,
    setSort,
    flagSel,
    setFlagSel,
    rows,
    /** 거른 뒤 전체 줄 수 */
    total: first?.total ?? 0,
    /** 정렬 · 거르기 전 줄 수 — 표 머리 · 탭 개수 */
    unfilteredTotal: first?.unfilteredTotal,
    flagOptions: first?.flagOptions ?? [],
    /** 필터를 바꿔 다시 부르는 중(이전 값을 보여 주는 동안) */
    refetching: pages.isFetching && !pages.isFetchingNextPage,
    pages,
  };
}

export type ProductTableState = ReturnType<typeof useProductTable>;
