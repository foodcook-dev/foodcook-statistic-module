// 품목별 마진 표 — 1개당(판매가 → 장한 몫 → 마진)과 7일 · 12월 판매 · 순마진
// 정렬 · 표시(뱃지) 거르기는 서버에서 한다(useProductTable). 아래로 내리면 다음 50줄을 이어 부른다
import { useMemo, useRef } from 'react';
import { Cell2, DataTable, Num, type Column } from '@foodcook/ui';
import { HIDDEN_FLAGS, type ViewRow } from '../api/types';
import { STORE_TYPE_LABEL } from '../config/labels';
import type { ProductTableState } from '../hooks/useProductTable';
import BundleName from './BundleName';
import FlagChip from './FlagChip';
import { FlagFilterChips, FlagFilterHeader } from './FlagFilter';
import InfiniteMore from './InfiniteMore';
import { sumDeductions } from '../libs/margin-calc';

const visibleFlags = (r: ViewRow) => r.flags.filter((f) => !HIDDEN_FLAGS.includes(f));

const COLUMNS: Column<ViewRow>[] = [
  {
    key: 'name',
    header: '상품',
    minWidth: 260,
    sticky: 'left',
    render: (r) => (
      <Cell2
        main={<BundleName name={r.name} bundle={r.flags.includes('bundle')} />}
        sub={`#${r.productId} · ${r.brand}`}
      />
    ),
  },
  {
    key: 'where',
    header: '견적서',
    minWidth: 170,
    lowPriority: true,
    render: (r) => (
      <Cell2
        main={r.where}
        sub={
          r.rows.length === 1
            ? STORE_TYPE_LABEL[r.main.storeType]
            : `견적서 · 가맹/직영별 ${r.rows.length}개 합계`
        }
      />
    ),
  },
  {
    key: 'price',
    header: '판매가',
    align: 'right',
    sortable: true,
    width: 100,
    render: (r) => <Num value={r.main.unit.price} />,
  },
  {
    key: 'minus',
    header: '빠지는 돈',
    align: 'right',
    sortable: true,
    width: 100,
    render: (r) => (
      <span title={r.main.basis.map((b) => b.text).join('\n')}>
        <Num value={-sumDeductions(r.main.unit.deductions)} />
      </span>
    ),
  },
  {
    key: 'share',
    header: '장한 몫',
    align: 'right',
    sortable: true,
    width: 100,
    render: (r) => <Num value={r.main.unit.share} />,
  },
  {
    key: 'cost',
    header: '매입가',
    align: 'right',
    sortable: true,
    width: 100,
    render: (r) => <Num value={r.main.unit.cost} />,
  },
  {
    key: 'unitMargin',
    header: '1개당 마진',
    align: 'right',
    sortable: true,
    width: 110,
    render: (r) => <Num value={r.main.unit.margin} strong />,
  },
  {
    key: 'rate',
    header: '마진율',
    align: 'right',
    sortable: true,
    width: 80,
    lowPriority: true,
    render: (r) => <Num value={r.main.unit.marginRate} unit="%" digits={1} />,
  },
  {
    key: 'q7',
    header: '7일',
    align: 'right',
    sortable: true,
    width: 70,
    render: (r) => <Num value={r.q7} />,
  },
  {
    key: 'q30',
    header: '12월',
    align: 'right',
    sortable: true,
    width: 80,
    render: (r) => <Num value={r.q30} />,
  },
  {
    key: 'margin7',
    header: '7일 순마진',
    align: 'right',
    sortable: true,
    width: 110,
    lowPriority: true,
    render: (r) => <Num value={r.margin7} />,
  },
  {
    key: 'margin30',
    header: '12월 순마진',
    align: 'right',
    sortable: true,
    width: 120,
    render: (r) => <Num value={r.margin30} strong />,
  },
  {
    key: 'flags',
    // 머리글은 표 안에서 필터 아이콘을 달아 바꾼다(ProductMarginTable)
    header: '표시',
    // 칩은 한 줄로 둔다(줄바꿈하면 행 높이가 들쭉날쭉) — 많아야 3개라 그만큼 폭을 잡는다
    minWidth: 300,
    render: (r) => (
      <span className="flex flex-nowrap gap-1">
        {visibleFlags(r).map((f) => (
          <FlagChip key={f} flag={f} />
        ))}
      </span>
    ),
  },
];

export default function ProductMarginTable({
  table,
  onOpen,
  selectedKey,
  maxHeight = 640,
}: {
  table: ProductTableState;
  onOpen: (r: ViewRow) => void;
  selectedKey?: string | null;
  maxHeight?: number;
}) {
  const { sort, setSort, flagSel, setFlagSel, flagOptions, rows, pages } = table;
  const wrap = useRef<HTMLDivElement>(null);

  /** 「표시」 칸 머리에 필터 아이콘 — 노션처럼 칸 머리에서 바로 고른다 */
  const columns = useMemo(
    () =>
      COLUMNS.map((c) =>
        c.key === 'flags' && (flagOptions.length || flagSel.selected.length)
          ? {
              ...c,
              header: (
                <FlagFilterHeader options={flagOptions} value={flagSel} onChange={setFlagSel} />
              ),
            }
          : c,
      ),
    [flagOptions, flagSel, setFlagSel],
  );

  return (
    <div className="flex flex-col gap-2">
      {flagSel.selected.length > 0 && (
        <div className="px-5">
          <FlagFilterChips
            value={flagSel}
            onChange={setFlagSel}
            shown={table.total}
            total={table.unfilteredTotal ?? 0}
          />
        </div>
      )}
      <div
        ref={wrap}
        aria-busy={table.refetching}
        className={table.refetching ? 'opacity-60 transition-opacity' : 'transition-opacity'}
      >
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(r) => r.key}
          loading={pages.isLoading}
          error={pages.isError && !rows ? pages.error : undefined}
          onRetry={() => pages.refetch()}
          sort={sort}
          onSortChange={setSort}
          onRowClick={onOpen}
          selectedKey={selectedKey}
          maxHeight={maxHeight}
          dense
          empty={{ title: '조건에 맞는 상품이 없습니다' }}
        />
      </div>
      <InfiniteMore
        hasNextPage={pages.hasNextPage && !pages.isPlaceholderData}
        isFetchingNextPage={pages.isFetchingNextPage}
        fetchNextPage={pages.fetchNextPage}
        error={pages.isFetchNextPageError}
        loaded={rows?.length ?? 0}
        total={table.total}
        scrollIn={wrap}
        watch={rows}
        resetKey={JSON.stringify(table.query)}
      />
    </div>
  );
}
