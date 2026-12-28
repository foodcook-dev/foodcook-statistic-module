// 결재 상세(관리자) — 요약 · 직원 메모 · 바뀐 내용(줄마다 "수정 요청") · 승인 / 반려
import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { ArrowRight, Check, X } from 'lucide-react';
import {
  Banner,
  Button,
  Card,
  CardHeader,
  Checkbox,
  Chip,
  ConfirmModal,
  ErrorState,
  Input,
  Num,
  Page,
  PageHeader,
  ReasonModal,
  Skeleton,
  StatTile,
  Timeline,
  toast,
} from '@foodcook/ui';
import { dateTime } from '@foodcook/ui/lib/format';
import { format } from 'date-fns';

/** Timeline 은 시각 글자를 그대로 잘라 쓰므로 UTC(Z) 대신 로컬 시각으로 넘긴다 */
const local = (iso: string) => format(new Date(iso), "yyyy-MM-dd'T'HH:mm:ss");
import ChangeList from '../components/ChangeList';
import { APPROVAL_STATUS, L } from '../config/labels';
import {
  useApproval,
  useApprove,
  useEstimateApproval,
  useReject,
  useSales,
} from '../hooks/useQuoteData';
import { useQuoteEditor } from '../hooks/useQuoteEditor';
import { diffDrafts, lossItems } from '../libs/diff';
import BackMarginBadge from '../components/BackMarginBadge';

export default function ApprovalDetailPage() {
  const { requestId } = useParams();
  const navigate = useNavigate();
  const q = useApproval(requestId);
  const sales = useSales();
  const role = useQuoteEditor((s) => s.role);
  const approve = useApprove();
  const reject = useReject();
  const [marked, setMarked] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState(false);
  const [rejecting, setRejecting] = useState(false);

  const a = q.data;
  const { latest } = useEstimateApproval(a?.estimateId ?? null);
  const diff = useMemo(
    () => (a ? diffDrafts(a.base, a.proposed, sales.data) : null),
    [a, sales.data],
  );

  if (q.error)
    return (
      <Page>
        <ErrorState
          error={q.error}
          onRetry={() => navigate('/approvals')}
          title="결재 요청을 불러오지 못했습니다"
        />
      </Page>
    );
  if (!a || !diff)
    return (
      <Page>
        <Skeleton className="h-96 w-full" />
      </Page>
    );

  const isPending = a.status === 'pending';
  const canDecide = isPending && role === 'approver';
  const noPerm =
    role !== 'approver'
      ? '관리자만 결재할 수 있습니다 — 위에서 "관리자" 보기로 바꾸면 됩니다'
      : undefined;
  const before = diff.before.totals.quote;
  const after = diff.after.totals.quote;
  const lossList = lossItems(a.proposed, diff);
  const losses = lossList.length;
  const newLosses = lossList.filter((x) => x.isNew).length;
  const backMargin = diff.lines.filter((l) =>
    l.fields.some((f) => f.field === '계산서 매입가'),
  ).length;
  const markedCount = Object.keys(marked).length;
  const st = APPROVAL_STATUS[a.status];
  // 반려된 마지막 요청이면 견적서로 바로 가서 고친다(이후 다시 요청했으면 지난 반려라 링크 없음)
  const canFix = a.status === 'rejected' && latest?.id === a.id;
  const hasComments = Object.keys(a.lineComments ?? {}).length > 0;
  const openEditor = (lineId?: string) =>
    navigate(
      `/?estimate=${a.estimateId}${lineId ? `&line=${lineId}` : hasComments ? '&requested=1' : ''}`,
    );

  return (
    <Page>
      <PageHeader
        back="/approvals"
        breadcrumb={[{ label: '결재함', to: '/approvals' }]}
        title={`${a.franchiseName} 견적서 #${a.estimateId} 결재`}
        description={`${a.requester} · ${dateTime(a.requestedAt)} 요청`}
        chips={
          <Chip tone={st.tone} size="lg">
            {st.label}
          </Chip>
        }
        actions={
          isPending && (
            <>
              <Button
                variant="danger"
                icon={X}
                disabled={!canDecide}
                disabledReason={noPerm}
                onClick={() => setRejecting(true)}
              >
                반려{markedCount ? ` (${markedCount}개 수정 요청)` : ''}
              </Button>
              <Button
                variant="primary"
                icon={Check}
                disabled={!canDecide}
                disabledReason={noPerm}
                onClick={() => setConfirm(true)}
              >
                승인하고 적용
              </Button>
            </>
          )
        }
      />

      {a.status === 'approved' && (
        <Banner tone="success">
          {dateTime(a.decidedAt)}에 {a.decidedBy}가 승인했습니다. 지금 적용 중입니다.
        </Banner>
      )}
      {a.status === 'rejected' && (
        <Banner
          tone="error"
          action={
            canFix ? (
              <button
                type="button"
                className="inline-flex items-center gap-1"
                onClick={() => openEditor()}
              >
                {hasComments ? '수정 요청된 상품 고치러 가기' : '견적서에서 고치기'}
                <ArrowRight size={14} aria-hidden />
              </button>
            ) : undefined
          }
        >
          {dateTime(a.decidedAt)}에 {a.decidedBy}가 반려했습니다: <b>{a.rejectReason}</b>
        </Banner>
      )}

      <div className="desktop:grid-cols-4 grid grid-cols-2 gap-3">
        <StatTile
          size="md"
          label="바뀐 상품"
          value={diff.lines.length}
          unit="개"
          footer={
            backMargin ? <BackMarginBadge>백마진 {backMargin}개 포함</BackMarginBadge> : undefined
          }
        />
        <StatTile
          size="md"
          label={`${L.monthlyBill}`}
          value={after.final}
          unit="원"
          delta={after.final - before.final}
          deltaUnit="원"
          compare={`적용 중 ${before.final.toLocaleString('ko-KR')}원 대비`}
        />
        <StatTile
          size="md"
          label={`${L.margin}`}
          value={after.marginRate == null ? null : `${after.marginRate}%`}
          delta={
            after.marginRate != null && before.marginRate != null
              ? Math.round((after.marginRate - before.marginRate) * 10) / 10
              : null
          }
          deltaUnit="%p"
          compare="적용 중 대비"
        />
        <StatTile
          size="md"
          label={L.loss}
          value={losses}
          unit="개"
          onClick={
            losses
              ? () =>
                  document
                    .getElementById('loss-list')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              : undefined
          }
          footer={
            <span className={`t-caption-12 ${newLosses ? 'text-fg-danger' : 'text-fg-muted'}`}>
              {newLosses
                ? `이번 요청으로 새로 생김 ${newLosses}개 · 눌러서 보기`
                : losses
                  ? '모두 원래부터 손해 · 눌러서 보기'
                  : '매입가보다 싸게 파는 상품'}
            </span>
          }
        />
      </div>

      {losses > 0 && (
        <div id="loss-list" className="scroll-mt-24">
          <Card>
            <CardHeader
              title="손해 판매 상품"
              count={`${losses}개`}
              subtitle="견적가가 실제 매입가보다 낮은 상품입니다. 백마진이 있어도 실제 매입가로 판단합니다."
            />
            <ul className="divide-line-subtle flex flex-col divide-y" aria-label="손해 판매 상품">
              {lossList.map((x) => (
                <li key={x.lineId} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
                  <span className="t-body-14 text-fg-strong font-semibold">{x.name}</span>
                  {x.isNew ? (
                    <Chip tone="error">이번 요청으로 손해</Chip>
                  ) : (
                    <Chip tone="neutral">원래부터 손해</Chip>
                  )}
                  {x.changed && !x.isNew && <Chip tone="warning">이번에 바뀜</Chip>}
                  <span className="t-body-13 text-fg-muted">
                    견적가 <Num value={x.price} unit="원" /> · 매입가{' '}
                    <Num value={x.purchase} unit="원" /> ·{' '}
                    <span className="text-fg-danger font-semibold">
                      개당 <Num value={x.price - x.purchase} unit="원" signed />
                    </span>
                  </span>
                  {canFix && (
                    <Button
                      size="sm"
                      variant="secondary"
                      iconRight={ArrowRight}
                      className="ml-auto"
                      onClick={() => openEditor(x.lineId)}
                    >
                      견적서에서 고치기
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}

      <Card>
        <CardHeader title="직원 메모" />
        <p className="t-body-14 text-fg-body whitespace-pre-wrap">{a.memo || '메모 없음'}</p>
      </Card>

      <Card>
        <CardHeader
          title="바뀐 내용"
          count={`${diff.lines.length}개 상품`}
          subtitle={
            canDecide
              ? '고쳐야 할 상품은 [이 상품 수정 요청]을 체크하고 한 줄 남긴 뒤 반려합니다.'
              : canFix
                ? '[견적서에서 고치기]를 누르면 견적서의 그 상품 행으로 바로 이동합니다.'
                : undefined
          }
        />
        <ChangeList
          diff={diff}
          highlight={a.status === 'rejected' ? a.lineComments : marked}
          onOpenLine={canFix ? (c) => openEditor(c.lineId) : undefined}
          lossIds={new Set(lossList.map((x) => x.lineId))}
          renderAction={
            canDecide
              ? (c) => (
                  <div className="flex items-center gap-2">
                    <Checkbox
                      label="이 상품 수정 요청"
                      checked={c.lineId in marked}
                      onChange={(on) =>
                        setMarked((m) => {
                          const n = { ...m };
                          if (on) n[c.lineId] = '';
                          else delete n[c.lineId];
                          return n;
                        })
                      }
                    />
                    {c.lineId in marked && (
                      <Input
                        size="sm"
                        wrapClassName="w-64"
                        placeholder="예: 할인 폭이 너무 큽니다"
                        value={marked[c.lineId]}
                        onChange={(e) => setMarked((m) => ({ ...m, [c.lineId]: e.target.value }))}
                      />
                    )}
                  </div>
                )
              : undefined
          }
        />
      </Card>

      <Card>
        <CardHeader title="처리 이력" />
        <Timeline
          items={[
            { at: local(a.requestedAt), label: '결재 요청', by: a.requester, kind: 'user' },
            ...(a.decidedAt
              ? [
                  {
                    at: local(a.decidedAt),
                    label: a.status === 'approved' ? '승인 · 적용' : `반려 — ${a.rejectReason}`,
                    by: a.decidedBy,
                    kind: a.status === 'approved' ? ('system' as const) : ('warning' as const),
                  },
                ]
              : []),
          ]}
        />
      </Card>

      <ConfirmModal
        open={confirm}
        onOpenChange={setConfirm}
        title="승인하고 적용하시겠습니까?"
        description={`승인하면 바로 ${a.franchiseName} 견적서에 적용됩니다.`}
        confirmLabel="승인하고 적용"
        loading={approve.isPending}
        onConfirm={async () => {
          await approve.mutateAsync({ id: a.id, by: '관리자 B' });
          setConfirm(false);
          toast.success('승인했습니다', { body: '견적서에 적용됐습니다.' });
        }}
      >
        <p className="t-body-13 text-fg-body">
          바뀐 상품 {diff.lines.length}개 · 한 달 청구액 {before.final.toLocaleString('ko-KR')}원 →{' '}
          {after.final.toLocaleString('ko-KR')}원
        </p>
      </ConfirmModal>

      <ReasonModal
        open={rejecting}
        onOpenChange={setRejecting}
        title="반려 · 직원에게 돌려보내기"
        description="반려하면 직원 화면 맨 위에 사유가 보이고, 체크한 상품이 강조됩니다."
        confirmLabel={markedCount ? `${markedCount}개 수정 요청하고 반려` : '반려'}
        minLength={2}
        placeholder="예: 손해 판매 상품 가격을 다시 확인 바랍니다"
        loading={reject.isPending}
        note="반려 사유는 직원에게 그대로 보입니다"
        onConfirm={async (reason) => {
          await reject.mutateAsync({ id: a.id, by: '관리자 B', reason, comments: marked });
          setRejecting(false);
          toast.info('반려했습니다', {
            body: '직원이 고쳐서 다시 요청하면 결재함에 다시 보입니다.',
          });
        }}
      >
        {markedCount > 0 ? (
          <ul className="t-body-13 text-fg-body flex list-disc flex-col gap-1 pl-5">
            {diff.lines
              .filter((l) => l.lineId in marked)
              .map((l) => (
                <li key={l.lineId}>
                  {l.name}
                  {marked[l.lineId] ? ` — ${marked[l.lineId]}` : ''}
                </li>
              ))}
          </ul>
        ) : (
          <p className="t-body-13 text-fg-muted">
            수정 요청할 상품을 체크하지 않았습니다. 사유만 전달됩니다.
          </p>
        )}
      </ReasonModal>
    </Page>
  );
}
