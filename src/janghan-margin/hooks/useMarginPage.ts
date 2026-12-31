// 시안 A · B 가 같이 쓰는 화면 상태 — 필터 · meta · 요약 · 간선 매장 거르기
import { useCallback, useMemo } from 'react';
import { useMarginMeta, useMarginSummary } from './queries';
import { useMarginFilters } from './useMarginFilters';

export function useMarginPage() {
  const { filters, setFilters, query, tableOptions } = useMarginFilters();
  const metaQ = useMarginMeta();
  const meta = metaQ.data;
  /** 목데이터가 있어 요약 · 표를 부를 수 있는지 */
  const ready = !!meta && !meta.missing;
  const summaryQ = useMarginSummary(query, ready);
  const summary = summaryQ.data;

  /** 간선 매장 id → 브랜드 — 간선비를 브랜드로 거를 때 */
  const trunkStoreBrand = useMemo(() => {
    const m: Record<number, string> = {};
    for (const [id, s] of Object.entries(meta?.trunkStores ?? {})) m[Number(id)] = s.brand;
    return m;
  }, [meta]);

  /** 위 필터의 매장 묶음 · 손님 유형에 맞는 간선 매장인지 — 둘 다 전체면 거르지 않는다 */
  const { segment, customer } = filters;
  const storeFilter = useCallback(
    (id: number) => {
      const s = meta?.trunkStores[id];
      return (
        (segment === 'all' || s?.segment === segment) &&
        (customer === 'all' || s?.customer === customer)
      );
    },
    [meta, segment, customer],
  );
  const trunkStoreOk = segment === 'all' && customer === 'all' ? undefined : storeFilter;

  return {
    filters,
    setFilters,
    query,
    tableOptions,
    ready,
    meta,
    summary,
    missing: !!meta?.missing,
    /** 처음 불러오는 중 — 이전 값이 없을 때만 */
    loading: metaQ.isLoading || (ready && !summary && !summaryQ.isError),
    error: (metaQ.isError && !meta) || (summaryQ.isError && !summary),
    /** 필터를 바꿔 요약을 다시 부르는 중(이전 값을 보여 주는 동안) */
    summaryRefetching: summaryQ.isFetching && summaryQ.isPlaceholderData,
    trunkStoreBrand,
    trunkStoreOk,
  };
}
