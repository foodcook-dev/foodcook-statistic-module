// 주문 내역 — 언제 · 어느 매장이 · 어느 앱으로 주문했는지(mock/orders.json, git 에 올리지 않는 실데이터)
// 매장명 · 주문번호로 찾는다(띄어쓰기 · 하이픈 · 대소문자 무시, 주문번호는 일부만 넣어도 된다)
// 주문 앱(브랜드쿡 · 식자재쿡)으로 거를 수 있다 — 검색과 함께 걸린다
import { useMemo, useState } from 'react';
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
import { useOrders } from '../hooks/useOrders';
import OrderAppBadge from './OrderAppBadge';
import type { OrderLine } from '../types';

const PAGE_SIZE = 20;

/** 검색용 — 띄어쓰기 · 하이픈을 빼고 소문자로 */
const norm = (v: string) => v.replace(/[\s-]/g, '').toLowerCase();

/** 주문 앱 필터 — ALL_APPS 는 전체 */
const ALL_APPS = '__all__';

/** 주문 건수 — 주문번호가 가려진 줄은 매장 · 주문일로 한 주문을 어림한다(판매 줄만) */
function countOrders(lines: OrderLine[]) {
  const m = new Map<string, Set<string>>();
  for (const o of lines) {
    if (o.type !== 'sale') continue;
    if (!m.has(o.app)) m.set(o.app, new Set());
    m.get(o.app)!.add(o.orderNo ?? `${o.storeName}|${o.date}`);
  }
  return m;
}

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
  const [app, setApp] = useState<string>(ALL_APPS);
  const all = state.status === 'ready' ? (state.data.orders[rowKey] ?? []) : undefined;
  const query = norm(q);
  // 검색만 건 줄 — 앱 버튼의 건수는 이 기준(앱을 바꿔도 건수가 흔들리지 않게)
  const searched = useMemo(
    () =>
      query
        ? all?.filter(
            (o) => norm(o.storeName).includes(query) || norm(o.orderNo ?? '').includes(query),
          )
        : all,
    [all, query],
  );
  const lines = useMemo(
    () => (app === ALL_APPS ? searched : searched?.filter((o) => o.app === app)),
    [searched, app],
  );
  const search = (v: string) => {
    setQ(v);
    setPage(1);
  };
  const pickApp = (v: string) => {
    setApp(v);
    setPage(1);
  };

  // 앱 목록은 이 상품의 전체 주문에서 — 검색 결과가 없어도 버튼은 그대로
  const appNames = useMemo(() => [...new Set((all ?? []).map((o) => o.app))].sort(), [all]);
  const searchedCounts = useMemo(() => countOrders(searched ?? []), [searched]);
  const appItems = [
    { value: ALL_APPS, label: '전체' },
    ...appNames.map((a) => ({
      value: a,
      label: `${a} ${won(searchedCounts.get(a)?.size ?? 0)}건`,
    })),
  ];

  const apps = useMemo(
    () => [...countOrders(lines ?? [])].map(([a, nos]) => `${a} ${won(nos.size)}건`),
    [lines],
  );
  // 고른 줄의 판매 − 환불 합계
  const net = useMemo(
    () => (lines ?? []).reduce((s, o) => s + (o.type === 'refund' ? -o.refund : o.sales), 0),
    [lines],
  );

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
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <SearchInput
            size="sm"
            wrapClassName="w-full sm:w-72"
            placeholder="매장명 또는 주문번호"
            aria-label="주문 내역 찾기"
            value={q}
            onChange={(e) => search(e.target.value)}
            onClear={() => search('')}
          />
          {appNames.length > 1 && (
            <Segmented
              size="sm"
              aria-label="주문 앱"
              value={app}
              onChange={pickApp}
              items={appItems}
            />
          )}
        </div>
      )}
      {lines && (
        <p className="t-caption-12 text-fg-muted">
          {query ? `"${q.trim()}" 검색 결과` : '12월'}
          {app !== ALL_APPS && ` · ${app}으로 주문한 것만`} {won(total)}줄
          {apps.length > 0 && ` · 주문 ${apps.join(' · ')}`} · 판매 − 환불 {won(net)}원 · 최근
          주문부터 · 부분환불은 − 로 표시합니다.
        </p>
      )}
      <DataTable
        dense
        columns={COLUMNS}
        rows={pageRows}
        loading={state.status === 'loading'}
        rowKey={(o) => o.id}
        empty={
          query || app !== ALL_APPS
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
      {total > PAGE_SIZE && (
        <Pagination page={page} size={PAGE_SIZE} total={total} onPage={setPage} />
      )}
    </div>
  );
}
