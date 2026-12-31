// 화면 필터 상태 — 위 필터(MarginQuery)와 표 보기 옵션으로 나눠 서버에 보낸다
// 검색어는 입력칸에 바로 보이고, 서버에는 300ms 동안 입력이 멈춘 뒤에 보낸다
import { useEffect, useMemo, useState } from 'react';
import type { MarginQuery } from '../api/types';

export interface Filters extends MarginQuery {
  /** 장한 외 파트너사 상품도 표에 보이기 */
  includeNonJanghan: boolean;
  /** 합계에서 빠지는 상품(매입가 없음 · 별도 규칙)도 표에 보이기 */
  showExcluded: boolean;
  /** true 면 견적서 · 가맹/직영 · 카드결제로 나뉜 줄을 상품 하나로 합친다(화면 토글은 반대로 "견적서별로 나눠 보기") */
  byProduct: boolean;
}

/** 품목별 마진 표 보기 옵션 */
export type TableOptions = Pick<Filters, 'byProduct' | 'showExcluded' | 'includeNonJanghan'>;

export const DEFAULT_FILTERS: Filters = {
  segment: 'fee',
  customer: 'all',
  group: 'all',
  brand: 'all',
  q: '',
  includeNonJanghan: false,
  showExcluded: false,
  byProduct: true,
};

/** 검색어 디바운스 시간(ms) */
export const SEARCH_DEBOUNCE_MS = 300;

/** 값이 ms 동안 바뀌지 않으면 그 값을 돌려준다 */
export function useDebouncedValue<T>(value: T, ms: number): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export function useMarginFilters() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const q = useDebouncedValue(filters.q, SEARCH_DEBOUNCE_MS);
  const { segment, customer, group, brand, byProduct, showExcluded, includeNonJanghan } = filters;

  /** 서버에 보내는 위 필터 — 검색어만 디바운스한 값 */
  const query = useMemo<MarginQuery>(
    () => ({ segment, customer, group, brand, q }),
    [segment, customer, group, brand, q],
  );
  const tableOptions = useMemo<TableOptions>(
    () => ({ byProduct, showExcluded, includeNonJanghan }),
    [byProduct, showExcluded, includeNonJanghan],
  );

  return { filters, setFilters, query, tableOptions };
}
