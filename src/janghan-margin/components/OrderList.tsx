// 주문 내역 — 언제 · 어느 매장이 · 어느 앱으로 주문했는지(mock/orders.json, git 에 올리지 않는 실데이터)
// 매장명 · 주문번호로 찾는다(띄어쓰기 · 하이픈 · 대소문자 무시, 주문번호는 일부만 넣어도 된다)
import { useMemo, useState } from 'react';
import {
  Cell2,
  DataTable,
  EmptyState,
  Num,
  Pagination,
  SearchInput,
  type Column,
} from '@foodcook/ui';
import { won } from '@/settlement-guide/libs/pb-calc';
import { useOrders } from '../hooks/useOrders';
import OrderAppBadge from './OrderAppBadge';
import type { OrderLine } from '../types';

const PAGE_SIZE = 20;

/** 검색용 — 띄어쓰기 · 하이픈을 빼고 소문자로 */
const norm = (v: string) => v.replace(/[\s-]/g, '').toLowerCase();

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

export default function OrderList({ rowKey }: { rowKey: string }) {
  const state = useOrders();
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const all = state.status === 'ready' ? (state.data.orders[rowKey] ?? []) : undefined;
  const query = norm(q);
  const lines = useMemo(
    () =>
      query
        ? all?.filter(
            (o) => norm(o.storeName).includes(query) || norm(o.orderNo ?? '').includes(query),
          )
        : all,
    [all, query],
  );
  const search = (v: string) => {
    setQ(v);
    setPage(1);
  };

  const apps = useMemo(() => {
    const m = new Map<string, Set<string>>();
    for (const o of lines ?? []) {
      if (o.type !== 'sale') continue;
      if (!m.has(o.app)) m.set(o.app, new Set());
      // 주문번호가 가려진 줄은 매장 · 주문일로 한 주문을 어림한다
      m.get(o.app)!.add(o.orderNo ?? `${o.storeName}|${o.date}`);
    }
    return [...m].map(([app, nos]) => `${app} ${won(nos.size)}건`);
  }, [lines]);

  if (state.status === 'missing' || state.status === 'error') {
    return (
      <EmptyState
        compact
        kind={state.status === 'error' ? 'error' : 'nodata'}
        title={
          state.status === 'error' ? '주문 내역을 읽지 못했습니다' : '주문 내역 파일이 없습니다'
        }
        description={
          state.status === 'error'
            ? 'orders.json 파일이 깨졌는지 확인해 주십시오.'
            : '매장명 · 주문번호가 들어 있어 git 에 올리지 않습니다. 담당 개발자에게 orders.json 을 받아 src/janghan-margin/mock/ 에 넣으면 보입니다.'
        }
      />
    );
  }

  const total = lines?.length ?? 0;
  const pageRows = lines?.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="flex flex-col gap-2">
      {all && all.length > 0 && (
        <SearchInput
          size="sm"
          wrapClassName="w-full sm:w-72"
          placeholder="매장명 또는 주문번호"
          aria-label="주문 내역 찾기"
          value={q}
          onChange={(e) => search(e.target.value)}
          onClear={() => search('')}
        />
      )}
      {lines && (
        <p className="t-caption-12 text-fg-muted">
          {query ? `"${q.trim()}" 검색 결과` : '12월'} {won(total)}줄
          {apps.length > 0 && ` · 주문 ${apps.join(' · ')}`} · 최근 주문부터 · 부분환불은 − 로
          표시합니다.
        </p>
      )}
      <DataTable
        dense
        columns={COLUMNS}
        rows={pageRows}
        loading={state.status === 'loading'}
        rowKey={(o) => o.id}
        empty={
          query
            ? {
                kind: 'noresult',
                title: '찾는 주문이 없습니다',
                description: '매장명이나 주문번호를 다시 확인해 주십시오.',
              }
            : { kind: 'nodata', title: '12월 주문이 없습니다' }
        }
      />
      {total > PAGE_SIZE && (
        <Pagination page={page} size={PAGE_SIZE} total={total} onPage={setPage} />
      )}
    </div>
  );
}
