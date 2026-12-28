// 결재함(관리자) — 결재 요청 목록
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { ArrowRight } from 'lucide-react';
import { Button, Card, Chip, DataTable, Num, Page, PageHeader, Tabs, Tooltip } from '@foodcook/ui';
import { useIsMobile } from '@foodcook/ui/hooks';
import { dateTime } from '@foodcook/ui/lib/format';
import { APPROVAL_STATUS } from '../config/labels';
import { useApprovals, useSales } from '../hooks/useQuoteData';
import { useQuoteEditor } from '../hooks/useQuoteEditor';
import { diffDrafts, lossItems, type LossItem } from '../libs/diff';
import type { ApprovalStatus } from '../types';
import BackMarginBadge from '../components/BackMarginBadge';

type Tab = ApprovalStatus | 'all';

export default function ApprovalListPage() {
  const mobile = useIsMobile();
  const q = useApprovals();
  const sales = useSales();
  const role = useQuoteEditor((s) => s.role);
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>('pending');

  const rows = useMemo(
    () =>
      (q.data ?? []).map((a) => {
        const d = diffDrafts(a.base, a.proposed, sales.data);
        return {
          a,
          changed: d.lines.length,
          backMargin: d.lines.filter((l) => l.fields.some((f) => f.field === '계산서 매입가'))
            .length,
          billDelta: d.after.totals.quote.final - d.before.totals.quote.final,
          warns: d.after.warnCount,
          losses: lossItems(a.proposed, d),
        };
      }),
    [q.data, sales.data],
  );
  // 견적서마다 마지막 요청만 — 그게 반려면 견적서로 바로 가서 고칠 수 있다
  const latestIds = new Set(
    (q.data ?? [])
      .filter((a, i, all) => all.findIndex((b) => b.estimateId === a.estimateId) === i)
      .map((a) => a.id),
  );
  const canFix = (a: (typeof rows)[number]['a']) => a.status === 'rejected' && latestIds.has(a.id);
  const openEditor = (a: (typeof rows)[number]['a']) =>
    navigate(
      `/?estimate=${a.estimateId}${Object.keys(a.lineComments ?? {}).length ? '&requested=1' : ''}`,
    );
  const fixButton = (a: (typeof rows)[number]['a'], wide?: boolean) => (
    <Button
      size="sm"
      variant="primary"
      iconRight={ArrowRight}
      className={wide ? 'w-full' : undefined}
      onClick={(e) => {
        e.stopPropagation();
        openEditor(a);
      }}
    >
      견적서에서 고치기
    </Button>
  );
  /** 손해 판매 — 개수 칩 + 마우스를 올리면 상품 이름 */
  const lossCell = (items: LossItem[]) => {
    if (!items.length) return <span className="text-fg-muted">없음</span>;
    const fresh = items.filter((x) => x.isNew).length;
    return (
      <Tooltip
        content={items
          .map(
            (x) =>
              `${x.name} (개당 ${(x.price - x.purchase).toLocaleString('ko-KR')}원${x.isNew ? ' · 이번 요청' : ''})`,
          )
          .join(' · ')}
      >
        <span tabIndex={0} className="inline-flex items-center gap-1">
          <Chip tone="error">{items.length}개</Chip>
          {fresh > 0 && <span className="t-caption-12 text-fg-danger">새로 {fresh}</span>}
        </span>
      </Tooltip>
    );
  };
  const count = (s: ApprovalStatus) => rows.filter((r) => r.a.status === s).length;
  const shown = tab === 'all' ? rows : rows.filter((r) => r.a.status === tab);

  return (
    <Page>
      <PageHeader
        title="결재함"
        description={
          role === 'approver'
            ? '직원이 요청한 견적서 변경입니다. 눌러서 바뀐 내용을 보고 승인하거나 반려합니다.'
            : '내가 요청한 결재의 진행 상황입니다. 승인 · 반려는 관리자가 합니다.'
        }
      />
      <Card padded={false}>
        <div className="px-5 pt-3">
          <Tabs<Tab>
            value={tab}
            onChange={setTab}
            items={[
              { value: 'pending', label: '결재 대기', count: count('pending') },
              { value: 'rejected', label: '반려', count: count('rejected') },
              { value: 'approved', label: '승인', count: count('approved') },
              { value: 'all', label: '전체', count: rows.length },
            ]}
          />
        </div>
        {mobile ? (
          <ul className="flex flex-col gap-2 p-3" aria-label="결재 목록">
            {!shown.length && (
              <li className="t-body-13 text-fg-muted py-8 text-center">결재할 것이 없습니다</li>
            )}
            {shown.map((r) => (
              <li key={r.a.id}>
                <button
                  type="button"
                  className="border-line-subtle bg-surface flex w-full flex-col gap-1 rounded-md border p-3 text-left"
                  onClick={() => navigate(`/approvals/${r.a.id}`)}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="t-body-14 text-fg-strong font-semibold">
                      {r.a.franchiseName} · #{r.a.estimateId}
                    </span>
                    <Chip tone={APPROVAL_STATUS[r.a.status].tone}>
                      {APPROVAL_STATUS[r.a.status].label}
                    </Chip>
                  </span>
                  <span className="t-caption-12 text-fg-muted">
                    {r.a.requester} · {dateTime(r.a.requestedAt)}
                  </span>
                  <span className="t-body-13 text-fg-body flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span>
                      바뀐 상품 <Num value={r.changed} unit="개" />
                    </span>
                    {r.backMargin > 0 && <BackMarginBadge>백마진 {r.backMargin}</BackMarginBadge>}
                    <span>
                      청구액 <Num value={r.billDelta} signed unit="원" />
                    </span>
                    {r.warns > 0 && <span className="text-fg-danger">경고 {r.warns}건</span>}
                    {r.losses.length > 0 && lossCell(r.losses)}
                  </span>
                </button>
                {canFix(r.a) && <div className="mt-1">{fixButton(r.a, true)}</div>}
              </li>
            ))}
          </ul>
        ) : (
          <DataTable
            rows={q.isLoading ? undefined : shown}
            loading={q.isLoading}
            rowKey={(r) => r.a.id}
            onRowClick={(r) => navigate(`/approvals/${r.a.id}`)}
            empty={{
              kind: 'nodata',
              title: '결재할 것이 없습니다',
              description: '직원이 결재를 요청하면 여기에 보입니다.',
            }}
            columns={[
              {
                key: 'status',
                header: '상태',
                width: 110,
                render: (r) => (
                  <Chip tone={APPROVAL_STATUS[r.a.status].tone}>
                    {APPROVAL_STATUS[r.a.status].label}
                  </Chip>
                ),
              },
              {
                key: 'franchise',
                header: '프랜차이즈 · 견적서',
                render: (r) => `${r.a.franchiseName} · #${r.a.estimateId}`,
              },
              { key: 'requester', header: '요청한 사람', width: 110, render: (r) => r.a.requester },
              {
                key: 'at',
                header: '요청 시각',
                width: 150,
                render: (r) => dateTime(r.a.requestedAt),
              },
              {
                key: 'changed',
                header: '바뀐 상품',
                align: 'right',
                width: 140,
                render: (r) => (
                  <span className="inline-flex items-center gap-1">
                    <Num value={r.changed} unit="개" />
                    {r.backMargin > 0 && <BackMarginBadge>백마진 {r.backMargin}</BackMarginBadge>}
                  </span>
                ),
              },
              {
                key: 'bill',
                header: '한 달 청구액 변화(원)',
                align: 'right',
                width: 160,
                render: (r) => <Num value={r.billDelta} signed />,
              },
              {
                key: 'loss',
                header: '손해 판매',
                width: 170,
                render: (r) => lossCell(r.losses),
              },
              {
                key: 'warn',
                header: '확인할 경고',
                align: 'right',
                width: 110,
                render: (r) => <Num value={r.warns} unit="건" />,
              },
              {
                key: 'fix',
                header: '',
                width: 150,
                align: 'right',
                render: (r) => (canFix(r.a) ? fixButton(r.a) : null),
              },
            ]}
          />
        )}
      </Card>
    </Page>
  );
}
