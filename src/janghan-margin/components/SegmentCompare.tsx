// 수수료 있는 매장 · 없는 매장 비교 — 수수료 있는 매장 · 수수료 없는 매장(판매사업자별) · 전체를 나란히 본다
// 줄을 누르면 위 필터의 수수료 구분 · 판매사업자가 그 줄로 바뀐다
import { Card, CardHeader, Chip, DataTable, Num, type Column } from '@foodcook/ui';
import { SEGMENT_TERM } from '../config/labels';
import type { SegmentSummary } from '../api/types';
import type { Filters } from '../hooks/useMarginFilters';
import { sumDeductions } from '../libs/margin-calc';
import TermLabel from './TermLabel';

/** 줄 id → 필터 */
function filterOf(id: string): Pick<Filters, 'segment' | 'customer'> {
  if (id === 'fee' || id === 'nofee' || id === 'all') return { segment: id, customer: 'all' };
  return { segment: 'nofee', customer: id as Filters['customer'] };
}

const COLUMNS: Column<SegmentSummary>[] = [
  {
    key: 'label',
    header: '구분',
    minWidth: 220,
    sticky: 'left',
    render: (s) =>
      s.sub ? (
        <span className="t-body-13 text-fg-body pl-4">└ {s.label}</span>
      ) : s.id === 'fee' || s.id === 'nofee' ? (
        <TermLabel
          label={<span className="text-fg-strong font-semibold">{s.label}</span>}
          help={SEGMENT_TERM[s.id].help}
        />
      ) : (
        <span className="text-fg-strong font-semibold">{s.label}</span>
      ),
  },
  {
    key: 'net',
    header: '12월 순매출',
    align: 'right',
    width: 130,
    render: (s) => <Num value={s.totals.net} />,
  },
  {
    key: 'minus',
    header: '빠지는 돈',
    align: 'right',
    width: 120,
    render: (s) => <Num value={-sumDeductions(s.totals.deductions)} />,
  },
  {
    key: 'cost',
    header: '매입',
    align: 'right',
    width: 130,
    render: (s) => <Num value={-s.totals.cost} />,
  },
  {
    key: 'margin',
    header: '장한 순마진',
    align: 'right',
    width: 130,
    render: (s) => <Num value={s.totals.margin} strong />,
  },
  {
    key: 'rate',
    header: '순마진율',
    align: 'right',
    width: 90,
    render: (s) => <Num value={s.totals.marginRate} unit="%" digits={1} />,
  },
  {
    key: 'sik',
    header: <TermLabel label={SEGMENT_TERM.sik.label} help={SEGMENT_TERM.sik.help} />,
    align: 'right',
    width: 130,
    lowPriority: true,
    render: (s) => <Num value={s.sikjajaeShare} unit="%" digits={0} />,
  },
  {
    key: 'excluded',
    header: '합계 제외',
    align: 'right',
    width: 90,
    lowPriority: true,
    render: (s) => (s.excluded ? <Chip tone="warning">{s.excluded}줄</Chip> : '–'),
  },
];

export default function SegmentCompare({
  segments,
  filters,
  onChange,
}: {
  segments: SegmentSummary[];
  filters: Filters;
  onChange: (f: Filters) => void;
}) {
  if (segments.length < 2) return null;
  const selected = filters.customer !== 'all' ? filters.customer : filters.segment;
  return (
    <Card padded={false} className="flex flex-col gap-3 px-4 py-4 lg:px-5">
      <CardHeader title={SEGMENT_TERM.title} subtitle={SEGMENT_TERM.desc} />
      <DataTable
        columns={COLUMNS}
        rows={segments}
        rowKey={(s) => s.id}
        selectedKey={selected}
        onRowClick={(s) => onChange({ ...filters, ...filterOf(s.id), brand: 'all' })}
        dense
      />
    </Card>
  );
}
