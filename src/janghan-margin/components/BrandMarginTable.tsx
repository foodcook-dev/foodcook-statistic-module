// 브랜드별 12월 순마진 — 행을 누르면 그 브랜드로 거른다
import { Chip, DataTable, Num, type Column } from '@foodcook/ui';
import { GROUP_LABEL } from '../config/rules';
import type { BrandSummary } from '../hooks/useMarginData';
import { sumDeductions } from '../libs/margin-calc';

const COLUMNS: Column<BrandSummary>[] = [
  {
    key: 'brand',
    header: '브랜드',
    minWidth: 150,
    sticky: 'left',
    render: (b) => <span className="text-fg-strong font-semibold">{b.brand}</span>,
  },
  {
    key: 'groups',
    header: '정산 종류',
    minWidth: 150,
    lowPriority: true,
    render: (b) => (
      <span className="flex flex-wrap gap-1">
        {b.groups.map((g) => (
          <Chip key={g} tone="neutral" variant="outline">
            {GROUP_LABEL[g]}
          </Chip>
        ))}
      </span>
    ),
  },
  {
    key: 'net',
    header: '12월 순매출',
    align: 'right',
    width: 130,
    render: (b) => <Num value={b.totals.net} />,
  },
  {
    key: 'minus',
    header: '빠지는 돈',
    align: 'right',
    width: 120,
    render: (b) => <Num value={-sumDeductions(b.totals.deductions)} />,
  },
  {
    key: 'cost',
    header: '매입',
    align: 'right',
    width: 130,
    render: (b) => <Num value={-b.totals.cost} />,
  },
  {
    key: 'margin',
    header: '장한 순마진',
    align: 'right',
    width: 130,
    render: (b) => <Num value={b.totals.margin} strong />,
  },
  {
    key: 'rate',
    header: '순마진율',
    align: 'right',
    width: 90,
    render: (b) => <Num value={b.totals.marginRate} unit="%" digits={1} />,
  },
  {
    key: 'loss',
    header: '손해 판매',
    align: 'right',
    width: 90,
    lowPriority: true,
    render: (b) => (b.loss ? <Chip tone="error">{b.loss}줄</Chip> : '–'),
  },
  {
    key: 'excluded',
    header: '합계 제외',
    align: 'right',
    width: 90,
    lowPriority: true,
    render: (b) => (b.excluded ? <Chip tone="warning">{b.excluded}줄</Chip> : '–'),
  },
];

export default function BrandMarginTable({
  brands,
  selected,
  onSelect,
  maxHeight,
}: {
  brands: BrandSummary[];
  selected: string;
  /** 누른 행의 브랜드 — 다시 누르면 풀지(시안 A) 그대로 둘지(시안 B)는 쓰는 쪽이 정한다 */
  onSelect: (brand: string) => void;
  maxHeight?: number;
}) {
  return (
    <DataTable
      columns={COLUMNS}
      rows={brands}
      rowKey={(b) => b.brand}
      selectedKey={selected === 'all' ? null : selected}
      onRowClick={(b) => onSelect(b.brand)}
      maxHeight={maxHeight}
      dense
    />
  );
}
