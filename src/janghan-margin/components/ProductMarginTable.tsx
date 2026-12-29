// 품목별 마진 표 — 1개당(판매가 → 장한 몫 → 마진)과 7일 · 12월 판매 · 순마진
import { useMemo, useState } from 'react';
import { Cell2, DataTable, Num, type Column } from '@foodcook/ui';
import { STORE_TYPE_LABEL } from '../config/labels';
import BundleName from './BundleName';
import FlagChip from './FlagChip';
import { FlagFilterChips, FlagFilterHeader, type FlagSel } from './FlagFilter';
import type { Flag } from '../types';
import type { ViewRow } from '../hooks/useMarginData';
import { sumDeductions } from '../libs/margin-calc';

const SORT_VALUE: Record<string, (r: ViewRow) => number> = {
  price: (r) => r.main.unit.price,
  minus: (r) => sumDeductions(r.main.unit.deductions),
  share: (r) => r.main.unit.share,
  cost: (r) => r.main.unit.cost ?? -Infinity,
  unitMargin: (r) => r.main.unit.margin ?? -Infinity,
  rate: (r) => r.main.unit.marginRate ?? -Infinity,
  q7: (r) => r.q7,
  q30: (r) => r.q30,
  margin7: (r) => r.margin7 ?? -Infinity,
  margin30: (r) => r.margin30 ?? -Infinity,
};

/** 표시 칸에 안 그리는 표시 — 필터에서도 뺀다 */
const HIDDEN_FLAGS: Flag[] = ['cost_fallback', 'bundle'];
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
  rows,
  onOpen,
  selectedKey,
  maxHeight = 640,
}: {
  rows: ViewRow[];
  onOpen: (r: ViewRow) => void;
  selectedKey?: string | null;
  maxHeight?: number;
}) {
  const [sort, setSort] = useState('-margin30');
  const [flagSel, setFlagSel] = useState<FlagSel>({ selected: [], mode: 'any' });

  /** 지금 표에 있는 표시와 상품 수 — 많은 순 */
  const flagOptions = useMemo(() => {
    const n = new Map<Flag, number>();
    for (const r of rows) for (const f of visibleFlags(r)) n.set(f, (n.get(f) ?? 0) + 1);
    return [...n].map(([flag, count]) => ({ flag, count })).sort((a, b) => b.count - a.count);
  }, [rows]);

  /** 「표시」 칸 머리에 필터 아이콘 — 노션처럼 칸 머리에서 바로 고른다 */
  const columns = useMemo(
    () =>
      COLUMNS.map((c) =>
        c.key === 'flags' && flagOptions.length
          ? {
              ...c,
              header: (
                <FlagFilterHeader options={flagOptions} value={flagSel} onChange={setFlagSel} />
              ),
            }
          : c,
      ),
    [flagOptions, flagSel],
  );

  const filtered = useMemo(() => {
    const sel = flagSel.selected;
    if (!sel.length) return rows;
    return rows.filter((r) => {
      const has = r.flags.some((f) => sel.includes(f));
      return flagSel.mode === 'any' ? has : !has;
    });
  }, [rows, flagSel]);

  const sorted = useMemo(() => {
    const desc = sort.startsWith('-');
    const get = SORT_VALUE[sort.replace(/^-/, '')];
    if (!get) return filtered;
    return [...filtered].sort((a, b) => (desc ? get(b) - get(a) : get(a) - get(b)));
  }, [filtered, sort]);

  return (
    <div className="flex flex-col gap-2">
      {flagSel.selected.length > 0 && (
        <div className="px-5">
          <FlagFilterChips
            value={flagSel}
            onChange={setFlagSel}
            shown={filtered.length}
            total={rows.length}
          />
        </div>
      )}
      <DataTable
        columns={columns}
        rows={sorted}
        rowKey={(r) => r.key}
        sort={sort}
        onSortChange={setSort}
        onRowClick={onOpen}
        selectedKey={selectedKey}
        maxHeight={maxHeight}
        dense
        empty={{ title: '조건에 맞는 상품이 없습니다' }}
      />
    </div>
  );
}
