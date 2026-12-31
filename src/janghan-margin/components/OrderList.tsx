// 주문 내역 — 언제 · 어느 매장이 · 어느 앱으로 주문했는지(mock/orders.json, git 에 올리지 않는 실데이터)
// 매장명 · 주문번호로 찾는다(띄어쓰기 · 하이픈 · 대소문자 무시, 주문번호는 일부만 넣어도 된다)
// 주문 앱(브랜드쿡 · 식자재쿡)으로 거를 수 있다 — 검색과 함께 걸린다
// 검색 · 앱 거르기 · 건수 · 합계는 서버에서 한다(useOrderPage). 20줄씩 쪽 번호로 넘긴다
import { useEffect, useMemo, useState } from 'react';
import {
  Cell2,
  DataTable,
  EmptyState,
  Num,
  Pagination,
  SearchInput,
  Segmented,
  type Column,
} from '@foodcook/ui';
import { won } from '@/settlement-guide/libs/pb-calc';
import { ORDER_PAGE, useOrderPage } from '../hooks/queries';
import { SEARCH_DEBOUNCE_MS, useDebouncedValue } from '../hooks/useMarginFilters';
import OrderAppBadge from './OrderAppBadge';
import type { OrderLine } from '../types';

/** 주문 앱 필터 — ALL_APPS 는 전체(서버에는 'all' 로 보낸다) */
const ALL_APPS = '__all__';

const COLUMNS: Column<OrderLine>[] = [
  {
    key: 'date',
    header: '주문일',
    width: 120,
    render: (o) => (
      <Cell2
        main={o.date}
        sub={
          o.type === 'refund'
            ? `부분환불 ${o.refundDate ?? ''}`
            : o.trunk
              ? `간선 배송 ${o.deliveryDate?.slice(5) ?? ''}`
              : undefined
        }
      />
    ),
  },
  {
    key: 'app',
    header: '주문 앱',
    width: 96,
    render: (o) => <OrderAppBadge app={o.app} />,
  },
  {
    key: 'store',
    header: '매장 · 주문번호',
    minWidth: 220,
    render: (o) => <Cell2 main={o.storeName} sub={o.orderNo ?? '주문번호 가려짐'} />,
  },
  {
    key: 'qty',
    header: '수량',
    align: 'right',
    width: 64,
    render: (o) => <Num value={o.type === 'refund' ? -o.refundQty : o.qty} />,
  },
  {
    key: 'price',
    header: '판매단가',
    align: 'right',
    width: 96,
    render: (o) => (o.unitPrice == null ? '–' : <Num value={o.unitPrice} />),
  },
  {
    key: 'amount',
    header: '판매 · 환불금액',
    align: 'right',
    width: 116,
    render: (o) => <Num value={o.type === 'refund' ? -o.refund : o.sales} />,
  },
  {
    key: 'cost',
    header: '매입단가',
    align: 'right',
    width: 96,
    render: (o) => (o.unitCost == null ? '모름' : <Num value={o.unitCost} />),
  },
];

export default function OrderList({ rowKeys }: { rowKeys: string[] }) {
  const [q, setQ] = useState('');
  const [app, setApp] = useState<string>(ALL_APPS);
  // 입력칸은 바로, 서버에는 입력이 멈춘 뒤에 보낸다
  const sentQ = useDebouncedValue(q, SEARCH_DEBOUNCE_MS);
  const query = useMemo(
    () => ({ rowKeys, q: sentQ, app: app === ALL_APPS ? 'all' : app }),
    [rowKeys, sentQ, app],
  );
  const [page, setPage] = useState(1);
  // 검색어 · 앱 · 상품이 바뀌면 첫 쪽으로
  useEffect(() => setPage(1), [query]);
  const res = useOrderPage(query, page);
  const first = res.data;
  const lines = first?.items;
  const searching = sentQ.trim() !== '';

  // 앱 목록은 이 상품의 전체 주문에서 — 검색 결과가 없어도 버튼은 그대로. 건수는 검색만 건 기준
  const appNames = first?.appNames ?? [];
  const appItems = [
    { value: ALL_APPS, label: '전체' },
    ...appNames.map((a) => ({
      value: a,
      label: `${a} ${won(first?.searchedAppOrders[a] ?? 0)}건`,
    })),
  ];
  const apps = Object.entries(first?.appOrders ?? {})
    .filter(([, n]) => n > 0)
    .map(([a, n]) => `${a} ${won(n)}건`);

  if (first?.missing || (res.isError && !first)) {
    const isError = !first?.missing;
    return (
      <EmptyState
        compact
        kind={isError ? 'error' : 'nodata'}
        title={isError ? '주문 내역을 읽지 못했습니다' : '주문 내역 파일이 없습니다'}
        description={
          isError
            ? 'orders.json 파일이 깨졌는지 확인해 주십시오.'
            : '매장명 · 주문번호가 들어 있어 git 에 올리지 않습니다. 담당 개발자에게 orders.json 을 받아 src/janghan-margin/mock/ 에 넣으면 보입니다.'
        }
      />
    );
  }

  const total = first?.total ?? 0;
  const refetching = res.isFetching && !res.isLoading;

  return (
    <div className="flex flex-col gap-2">
      {appNames.length > 0 && (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <SearchInput
            size="sm"
            wrapClassName="w-full sm:w-72"
            placeholder="매장명 또는 주문번호"
            aria-label="주문 내역 찾기"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onClear={() => setQ('')}
          />
          {appNames.length > 1 && (
            <Segmented
              size="sm"
              aria-label="주문 앱"
              value={app}
              onChange={setApp}
              items={appItems}
            />
          )}
        </div>
      )}
      {first && (
        <p className="t-caption-12 text-fg-muted">
          {searching ? `"${sentQ.trim()}" 검색 결과` : '12월'}
          {app !== ALL_APPS && ` · ${app}으로 주문한 것만`} {won(total)}줄
          {apps.length > 0 && ` · 주문 ${apps.join(' · ')}`} · 판매 − 환불 {won(first.net)}원 · 최근
          주문부터 · 부분환불은 − 로 표시합니다.
        </p>
      )}
      <div
        aria-busy={refetching}
        className={refetching ? 'opacity-60 transition-opacity' : 'transition-opacity'}
      >
        <DataTable
          dense
          columns={COLUMNS}
          rows={lines}
          loading={res.isLoading}
          rowKey={(o) => o.id}
          empty={
            searching || app !== ALL_APPS
              ? {
                  kind: 'noresult',
                  title: '찾는 주문이 없습니다',
                  description:
                    app !== ALL_APPS
                      ? `${app}으로 주문한 줄이 없습니다. 주문 앱을 "전체"로 바꿔 보십시오.`
                      : '매장명이나 주문번호를 다시 확인해 주십시오.',
                }
              : { kind: 'nodata', title: '12월 주문이 없습니다' }
          }
        />
      </div>
      {total > ORDER_PAGE && (
        <Pagination page={page} size={ORDER_PAGE} total={total} onPage={setPage} />
      )}
    </div>
  );
}
