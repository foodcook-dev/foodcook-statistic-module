// 확인 필요 — SCM 매입가 요청 · 손해 판매 · 별도 규칙 · 장한 외 판매
// 목록마다 서버에서 50줄씩 이어 부른다(useCheckPages). 제목 옆 개수는 요약 응답(checkCounts)에서
import { useMemo, useRef } from 'react';
import { Card, CardHeader, Cell2, Chip, DataTable, Num, type Column } from '@foodcook/ui';
import { won } from '@/settlement-guide/libs/pb-calc';
import type { CheckKind, CheckRow, MarginQuery, SummaryResponse, ViewRow } from '../api/types';
import { FLAG } from '../config/labels';
import { useCheckPages } from '../hooks/queries';
import BundleName from './BundleName';
import InfiniteMore from './InfiniteMore';

const base: Column<CheckRow>[] = [
  {
    key: 'name',
    header: '상품',
    minWidth: 260,
    sticky: 'left',
    render: (r) => (
      <Cell2
        main={<BundleName name={r.name} bundle={r.rows.some((x) => x.bundle)} />}
        sub={`#${r.productId} · ${r.brands.join(' · ')}`}
      />
    ),
  },
  {
    key: 'partner',
    header: '파트너사',
    minWidth: 130,
    lowPriority: true,
    render: (r) => r.partner,
  },
  {
    key: 'q30',
    header: '12월 수량',
    align: 'right',
    width: 90,
    render: (r) => <Num value={r.q30} />,
  },
  {
    key: 'net30',
    header: '12월 순매출',
    align: 'right',
    width: 120,
    render: (r) => <Num value={r.net30} />,
  },
];
const lossCols: Column<CheckRow>[] = [
  ...base,
  {
    key: 'unit',
    header: '1개당 마진',
    align: 'right',
    width: 110,
    render: (r) => <Num value={r.unitMargin} />,
  },
  {
    key: 'm30',
    header: '12월 순마진',
    align: 'right',
    width: 120,
    render: (r) => <Num value={r.margin30} strong />,
  },
];

function Block({
  id,
  query,
  count,
  title,
  subtitle,
  columns,
  tone,
  inTotal,
  maxHeight,
  onOpen,
  selectedKey,
}: {
  /** 목록 종류 — 같은 상품이 두 목록에 있어도 연 목록에만 선택 표시(view.key 에 종류가 들어 있다) */
  id: CheckKind;
  query: MarginQuery;
  /** 상품 수 — 요약 응답의 checkCounts */
  count: number;
  title: string;
  subtitle: string;
  columns: Column<CheckRow>[];
  tone: 'error' | 'warning' | 'neutral';
  /** 마진 합계에 들어가는 목록인지 */
  inTotal: boolean;
  maxHeight: number;
  /** 행을 누르면 상품 상세를 연다 */
  onOpen?: (view: ViewRow) => void;
  selectedKey?: string;
}) {
  const pages = useCheckPages(id, query);
  const rows = useMemo(() => pages.data?.pages.flatMap((p) => p.items), [pages.data]);
  const wrap = useRef<HTMLDivElement>(null);
  const refetching = pages.isFetching && !pages.isFetchingNextPage;
  return (
    <Card padded={false}>
      <div className="px-5 pt-4">
        <CardHeader
          title={title}
          count={
            <span className="inline-flex items-center gap-1">
              <Chip tone={tone}>{count}개 상품</Chip>
              <Chip
                tone={inTotal ? 'info' : 'neutral'}
                variant="outline"
                title={
                  inTotal
                    ? '마진을 계산할 수 있어 합계에 그대로 들어갑니다(마이너스로 더해짐).'
                    : '마진을 계산할 수 없거나 대상이 아니어서 합계에서 뺐습니다.'
                }
              >
                {inTotal ? '합계 포함' : '합계 제외'}
              </Chip>
            </span>
          }
          subtitle={subtitle}
        />
      </div>
      <div
        ref={wrap}
        aria-busy={refetching}
        className={refetching ? 'opacity-60 transition-opacity' : 'transition-opacity'}
      >
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(r) => r.view.key}
          loading={pages.isLoading}
          error={pages.isError && !rows ? pages.error : undefined}
          onRetry={() => pages.refetch()}
          onRowClick={onOpen && ((r) => onOpen(r.view))}
          selectedKey={selectedKey}
          maxHeight={maxHeight}
          dense
          stickyHeader
          empty={{ kind: 'nodata', title: '해당하는 상품이 없습니다' }}
          className="rounded-none border-x-0 border-b-0"
        />
      </div>
      <InfiniteMore
        hasNextPage={pages.hasNextPage && !pages.isPlaceholderData}
        isFetchingNextPage={pages.isFetchingNextPage}
        fetchNextPage={pages.fetchNextPage}
        error={pages.isFetchNextPageError}
        loaded={rows?.length ?? 0}
        total={pages.data?.pages[0]?.total ?? 0}
        scrollIn={wrap}
        watch={rows}
        resetKey={JSON.stringify(query)}
      />
    </Card>
  );
}

export default function CheckLists({
  query,
  summary,
  maxHeight = 360,
  onOpen,
  selectedKey,
}: {
  /** 위 필터 — 목록마다 같이 보낸다 */
  query: MarginQuery;
  /** 요약 응답 — 목록마다 상품 수(checkCounts) · 장한 외 순매출(nonJanghanNet) */
  summary: SummaryResponse;
  maxHeight?: number;
  /** 행을 누르면 품목별 마진과 같은 상품 상세를 연다 */
  onOpen?: (view: ViewRow) => void;
  /** 지금 열린 상품 상세 key — 선택 행 표시 */
  selectedKey?: string;
}) {
  const counts = summary.checkCounts;
  const common = { query, maxHeight, onOpen, selectedKey };
  return (
    <div className="flex flex-col gap-4">
      {counts.input > 0 && (
        <Block
          id="input"
          count={counts.input}
          inTotal={false}
          title="원가 입력 필요"
          subtitle={`${FLAG.cost_input.help} 예) 포클랜드오징어 — 원물 20kg 값 · 손질비 · 손질 후 나온 봉 수가 필요합니다.`}
          columns={base}
          tone="error"
          {...common}
        />
      )}
      <Block
        id="cost"
        count={counts.cost}
        inTotal={false}
        title="SCM 에 매입가 요청"
        subtitle={`${FLAG.cost_missing.help} 판매가 많은 순입니다.`}
        columns={base}
        tone="error"
        {...common}
      />
      <Block
        id="loss"
        count={counts.loss}
        inTotal={true}
        title="손해 판매"
        subtitle="빠지는 돈과 매입가를 빼면 마이너스인 상품입니다. 손해가 큰 순입니다 — 판매가 조정 또는 매입가 오류를 확인해야 합니다. 상품을 누르면 계산 내역이 열립니다."
        columns={lossCols}
        tone="error"
        {...common}
      />
      <Block
        id="special"
        count={counts.special}
        inTotal={false}
        title="별도 규칙이 필요한 상품"
        subtitle="판매가 0원(부막 0원 소스 등) · 수국칼 유니폼처럼 일반 공식이 맞지 않아 합계에서 뺀 상품입니다."
        columns={base}
        tone="warning"
        {...common}
      />
      <Block
        id="non"
        count={counts.non}
        inTotal={false}
        title="장한 외 파트너사 판매"
        subtitle={`싱싱 · 수랑 등 장한유통이 아닌 상품입니다. 12월 순매출 ${won(summary.nonJanghanNet)}원을 합계에서 뺐습니다.`}
        columns={base}
        tone="neutral"
        {...common}
      />
    </div>
  );
}
