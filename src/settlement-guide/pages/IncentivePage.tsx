// 프랜차이즈 매출장려금 — 지급 기준 4종 · 브랜드 표 · 행을 누르면 상세 드로어(?id=)
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import {
  Card,
  CardHeader,
  Chip,
  DataTable,
  Page,
  PageHeader,
  SearchInput,
  Segmented,
  type Column,
} from '@foodcook/ui';
import IncentiveDrawer from '../components/IncentiveDrawer';
import { INCENTIVE_PAY_DAY, INCENTIVES, PAY_RULES } from '../config/incentives';
import { BASIS, PAY_RULE_TONE } from '../config/labels';
import type { FranchiseIncentive } from '../types';

type Filter = 'all' | 'per_unit' | 'excluded';

const count = (f: FranchiseIncentive, basis: 'per_unit' | 'excluded' | 'rate') =>
  f.items.filter((i) => i.basis === basis).length;

const rateLabel = (f: FranchiseIncentive) => f.baseRates.map((r) => `${r.rate}%`).join(' / ');

/** 품목 수를 지급 기준 색 칩으로 — 없으면 대시 */
const countChip = (f: FranchiseIncentive, basis: 'per_unit' | 'excluded' | 'rate') => {
  const n = count(f, basis);
  return n ? <Chip tone={BASIS[basis].tone}>{n}개</Chip> : '–';
};

const COLUMNS: Column<FranchiseIncentive>[] = [
  {
    key: 'name',
    header: '브랜드',
    minWidth: 160,
    sticky: 'left',
    render: (f) => (
      <span className="text-fg-strong font-semibold">
        {f.names.join(' · ')}
        {f.exception && (
          <Chip tone="warning" className="ml-2">
            예외
          </Chip>
        )}
      </span>
    ),
  },
  { key: 'rate', header: '기본요율', align: 'right', width: 110, render: rateLabel },
  {
    key: 'per_unit',
    header: '건당지급',
    align: 'right',
    width: 90,
    render: (f) => countChip(f, 'per_unit'),
  },
  {
    key: 'rate_item',
    header: '요율지급',
    align: 'right',
    width: 90,
    render: (f) => countChip(f, 'rate'),
  },
  {
    key: 'excluded',
    header: '매출제외 표시',
    align: 'right',
    width: 110,
    render: (f) => countChip(f, 'excluded'),
  },
  {
    key: 'note',
    header: '특이사항',
    minWidth: 240,
    render: (f) => <span className="text-fg-muted line-clamp-1">{f.notes[0] ?? '–'}</span>,
  },
];

export default function IncentivePage() {
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const openId = params.get('id');
  const opened = INCENTIVES.find((f) => f.id === openId);

  const rows = useMemo(() => {
    const q = query.replace(/\s+/g, '');
    return INCENTIVES.filter(
      (f) =>
        (!q || f.names.some((n) => n.replace(/\s+/g, '').includes(q))) &&
        (filter === 'all' || count(f, filter) > 0),
    );
  }, [query, filter]);

  const open = (id: string | null) => {
    const next = new URLSearchParams(params);
    if (id) next.set('id', id);
    else next.delete('id');
    setParams(next, { replace: true });
  };
  const idx = rows.findIndex((r) => r.id === openId);

  return (
    <Page>
      <PageHeader
        title="프랜차이즈 매출장려금"
        description={`식자재쿡이 NB(범용) 상품 매출의 일부를 프랜차이즈 본사에 돌려주는 돈입니다. 매월 ${INCENTIVE_PAY_DAY}일에 정산합니다.`}
      />

      <Card>
        <CardHeader
          title="지급 기준 네 가지"
          subtitle="모든 브랜드에 매출제외 상품이 있습니다. 표에는 노션에 정리된 품목만 보입니다."
        />
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {PAY_RULES.map((r) => (
            <li
              key={r.key}
              className="border-line-subtle flex flex-col gap-1 rounded-md border p-3"
            >
              <span>
                <Chip tone={PAY_RULE_TONE[r.key]}>{r.title}</Chip>
              </span>
              <span className="t-body-14 text-fg-body">{r.body}</span>
              <span className="t-body-13 text-fg-muted">예) {r.example}</span>
            </li>
          ))}
        </ul>
      </Card>

      <Card padded={false}>
        <div className="flex flex-wrap items-center gap-2 px-5 pt-4 pb-3">
          <SearchInput
            size="sm"
            wrapClassName="w-full sm:w-64"
            placeholder="브랜드 이름"
            aria-label="브랜드 이름으로 찾기"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onClear={() => setQuery('')}
          />
          <Segmented<Filter>
            size="sm"
            aria-label="품목 조건"
            value={filter}
            onChange={setFilter}
            items={[
              { value: 'all', label: '전체' },
              { value: 'per_unit', label: '건당지급 있음' },
              { value: 'excluded', label: '매출제외 표시 있음' },
            ]}
          />
          <span className="t-caption-12 text-fg-muted ml-auto">
            {rows.length}곳 · 줄을 누르면 품목을 봅니다
          </span>
        </div>
        <DataTable
          columns={COLUMNS}
          rows={rows}
          rowKey={(f) => f.id}
          onRowClick={(f) => open(f.id)}
          selectedKey={openId}
          stickyHeader={false}
          empty={{ title: '찾는 브랜드가 없습니다', description: '이름을 다시 확인 부탁드립니다.' }}
        />
      </Card>

      <IncentiveDrawer
        item={opened}
        onClose={() => open(null)}
        onPrev={idx > 0 ? () => open(rows[idx - 1].id) : undefined}
        onNext={idx >= 0 && idx < rows.length - 1 ? () => open(rows[idx + 1].id) : undefined}
      />
    </Page>
  );
}
