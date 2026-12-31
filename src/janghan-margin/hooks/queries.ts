// 장한 마진 조회 훅 — 목업 API(api/mock-api.ts)를 TanStack Query 로 부른다
// queryKey 는 ['margin', 이름, 요청 객체]. 실제 API 로 바꿔도 이 파일은 그대로 둔다
import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { getChecks, getMeta, getOrders, getProducts, getSummary } from '../api/mock-api';
import type { CheckKind, MarginQuery, OrderQuery, ProductQuery } from '../api/types';

/** 한 번에 부르는 줄 수 — 품목 · 확인 목록 */
export const PRODUCT_PAGE = 50;
/** 한 번에 부르는 줄 수 — 주문 내역 */
export const ORDER_PAGE = 20;

const nextCursor = (last: { nextCursor: number | null }) => last.nextCursor ?? undefined;

/** 처음 한 번 — 파일 유무 · meta · 묶음 비교 · 브랜드 정산 종류 · 간선 매장 */
export function useMarginMeta() {
  return useQuery({ queryKey: ['margin', 'meta'], queryFn: getMeta });
}

/** 요약 — 필터를 바꾸는 동안에는 이전 값을 보여 준다 */
export function useMarginSummary(q: MarginQuery, enabled = true) {
  return useQuery({
    queryKey: ['margin', 'summary', q],
    queryFn: () => getSummary(q),
    placeholderData: keepPreviousData,
    enabled,
  });
}

/** 품목별 마진 — 무한 스크롤 */
export function useProductPages(q: ProductQuery, enabled = true) {
  return useInfiniteQuery({
    queryKey: ['margin', 'products', q],
    queryFn: ({ pageParam }) => getProducts(q, { cursor: pageParam, limit: PRODUCT_PAGE }),
    initialPageParam: 0,
    getNextPageParam: nextCursor,
    placeholderData: keepPreviousData,
    enabled,
  });
}

/** 확인 목록 — 무한 스크롤 */
export function useCheckPages(kind: CheckKind, q: MarginQuery, enabled = true) {
  return useInfiniteQuery({
    queryKey: ['margin', 'checks', { kind, ...q }],
    queryFn: ({ pageParam }) => getChecks(kind, q, { cursor: pageParam, limit: PRODUCT_PAGE }),
    initialPageParam: 0,
    getNextPageParam: nextCursor,
    placeholderData: keepPreviousData,
    enabled,
  });
}

/** 상품 상세 주문 내역 — 페이지 넘김(page 는 1부터). 드로어 안이라 무한 스크롤 대신 쪽 번호로 넘긴다 */
export function useOrderPage(q: OrderQuery, page: number, enabled = true) {
  return useQuery({
    queryKey: ['margin', 'orders', q, page],
    queryFn: () => getOrders(q, { cursor: (page - 1) * ORDER_PAGE, limit: ORDER_PAGE }),
    placeholderData: keepPreviousData,
    enabled,
  });
}
