// ① 견적서 고르기 — 한 화면에 수십 건이 보이는 목록 표. 행을 누르면 그 견적서 편집 화면으로 간다
import type { ReactNode } from 'react';
import {
  Card,
  Chip,
  DataTable,
  Num,
  Pagination,
  SearchInput,
  Select,
  Tabs,
  Toolbar,
  Tooltip,
  type Column,
} from '@foodcook/ui';
import { ESTIMATE_HELP, ESTIMATE_STATUS, PRODUCT_TYPE } from '../config/labels';
import {
  useEstimateList,
  type EstimateStatus,
  type EstimateSummary,
  type ProductType,
  type StatusFilter,
} from '../hooks/useEstimateList';

/** 머리글 — 점선 밑줄 + 툴팁 풀이 */
const head = (label: string, help: string) => (
  <Tooltip content={help}>
    <span className="underline decoration-dotted underline-offset-4">{label}</span>
  </Tooltip>
);

const MS_DAY = 86_400_000;
/** 오늘 기준 남은 기간 — "35개월 남음" · "12일 남음" · "40일 지남" */
function remain(r: EstimateSummary): ReactNode {
  if (!r.startDate) return '계약 전';
  if (!r.endDate) return <span className="text-fg-brand-strong font-semibold">종료일 없음</span>;
  const today = new Date(new Date().toISOString().slice(0, 10)).getTime();
  const start = new Date(r.startDate).getTime();
  const end = new Date(r.endDate).getTime();
  if (start > today) return `${Math.ceil((start - today) / MS_DAY)}일 뒤 시작`;
  const days = Math.round((end - today) / MS_DAY);
  if (days < 0) return `${-days}일 지남`;
  if (days < 60) return <span className="text-fg-brand-strong font-semibold">{days}일 남음</span>;
  return `${Math.floor(days / 30)}개월 남음`;
}

const STATUS_KEYS = Object.keys(ESTIMATE_STATUS) as EstimateStatus[];

export default function EstimateTable({
  onPick,
  selectedId,
}: {
  onPick: (estimateId: number) => void;
  /** 마지막으로 연 견적서 — 표에서 강조 */
  selectedId?: number | null;
}) {
  const { query, state, page, total, allCount, statusCounts, partnerOptions, rows } =
    useEstimateList();

  // 한 줄 행(36) — 한 화면에 더 많이 보이게 2줄 셀을 쓰지 않는다
  const typeCol = (t: ProductType): Column<EstimateSummary> => ({
    key: `type-${t}`,
    header: head(t, `${PRODUCT_TYPE[t].help} ${ESTIMATE_HELP.lines}`),
    align: 'right',
    width: 56,
    render: (r) => (
      <span className="text-fg-muted">
        <Num value={r.typeCounts[t]} />
      </span>
    ),
  });
  const columns: Column<EstimateSummary>[] = [
    {
      key: 'franchise',
      header: '프랜차이즈',
      sortable: true,
      sticky: 'left',
      minWidth: 168,
      render: (r) => (
        <span className="flex min-w-0 items-baseline gap-1.5">
          <span className="text-fg-strong truncate font-semibold" title={r.franchise}>
            {r.franchise}
          </span>
          <span className="t-caption-12 text-fg-muted shrink-0 tabular-nums">#{r.id}</span>
        </span>
      ),
    },
    {
      key: 'contractType',
      header: '계약',
      lowPriority: true,
      width: 84,
      render: (r) => <span className="text-fg-muted whitespace-nowrap">{r.contractType}</span>,
    },
    {
      key: 'status',
      header: '상태',
      sortable: true,
      width: 104,
      render: (r) => {
        const s = ESTIMATE_STATUS[r.status];
        return (
          <Chip tone={s.tone} title={s.help}>
            {s.label}
          </Chip>
        );
      },
    },
    {
      key: 'period',
      header: head('계약 기간', ESTIMATE_HELP.period),
      sortable: true,
      minWidth: 184,
      render: (r) =>
        r.startDate ? (
          <span className="whitespace-nowrap tabular-nums">
            {r.startDate} ~ {r.endDate ?? ''}
          </span>
        ) : (
          <span className="text-fg-muted">–</span>
        ),
    },
    {
      key: 'remain',
      header: '남은 기간',
      lowPriority: true,
      width: 104,
      render: (r) => <span className="t-body-13 text-fg-muted whitespace-nowrap">{remain(r)}</span>,
    },
    {
      key: 'lines',
      header: head('견적 상품', ESTIMATE_HELP.lines),
      sortable: true,
      align: 'right',
      width: 88,
      render: (r) => <Num value={r.lineCount} strong />,
    },
    typeCol('기본'),
    typeCol('범용'),
    typeCol('전용'),
    {
      key: 'avgDiscount',
      header: head('평균 할인율', ESTIMATE_HELP.avgDiscount),
      sortable: true,
      align: 'right',
      width: 104,
      render: (r) => <Num value={r.avgDiscountRate} unit="%" digits={1} />,
    },
    {
      key: 'partners',
      header: '판매파트너',
      minWidth: 140,
      render: (r) =>
        !r.partners.length ? (
          <span className="text-fg-muted">없음</span>
        ) : r.partners.length === 1 ? (
          <span className="block truncate">{r.partners[0]}</span>
        ) : (
          <Tooltip content={r.partners.join(' · ')}>
            <span className="block truncate">
              {r.partners[0]} <span className="text-fg-muted">외 {r.partners.length - 1}</span>
            </span>
          </Tooltip>
        ),
    },
    {
      key: 'stores',
      header: head('소속 매장', ESTIMATE_HELP.stores),
      sortable: true,
      align: 'right',
      width: 96,
      render: (r) => <Num value={r.storeCount} unit="곳" />,
    },
    {
      key: 'estimatedAt',
      header: '견적 작성일',
      sortable: true,
      width: 112,
      render: (r) => <span className="whitespace-nowrap tabular-nums">{r.estimatedAt}</span>,
    },
  ];

  return (
    <Card className="flex flex-col gap-3">
      <Tabs<StatusFilter>
        size="sm"
        value={state.status}
        onChange={(status) => state.set({ status })}
        items={[
          ...STATUS_KEYS.map((s) => ({
            value: s,
            label: ESTIMATE_STATUS[s].label,
            count: statusCounts[s],
          })),
          { value: 'all' as const, label: '전체', count: allCount },
        ]}
      />
      <Toolbar
        left={
          <div className="flex flex-wrap items-center gap-2">
            <SearchInput
              size="sm"
              wrapClassName="w-64"
              placeholder="프랜차이즈 이름 · 견적서 번호"
              value={state.keyword}
              onChange={(e) => state.set({ keyword: e.target.value })}
              onClear={() => state.set({ keyword: '' })}
            />
            <Select
              size="sm"
              aria-label="판매파트너"
              className="w-52"
              value={state.partner}
              options={partnerOptions}
              onChange={(partner) => state.set({ partner })}
            />
            <span className="t-body-13 text-fg-muted">
              <Num value={total} unit="건" />
            </span>
          </div>
        }
      />
      <DataTable
        dense
        columns={columns}
        rows={rows}
        rowKey={(r) => String(r.id)}
        loading={query.isLoading}
        error={query.error}
        onRetry={() => query.refetch()}
        onRowClick={(r) => onPick(r.id)}
        selectedKey={selectedId ? String(selectedId) : null}
        sort={state.sort}
        onSortChange={(sort) => state.set({ sort })}
        maxHeight="calc(100vh - 300px)"
        empty={{
          kind: 'noresult',
          title: '조건에 맞는 견적서가 없습니다',
          description: '검색어나 상태 · 판매파트너를 바꿔 보십시오.',
        }}
      />
      {total > 0 && (
        <Pagination
          page={page}
          size={state.size}
          total={total}
          onPage={(p) => state.set({ page: p })}
          onSize={(size) => state.set({ size })}
          sizes={[30, 50, 100]}
        />
      )}
    </Card>
  );
}
