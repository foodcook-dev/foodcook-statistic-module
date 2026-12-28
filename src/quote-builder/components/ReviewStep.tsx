// ④ 확인하고 결재 요청 — 한 달 합계 · 바뀐 내용 · 막는 조건 · 결재 요청
import { useState } from 'react';
import { Send } from 'lucide-react';
import { Banner, Button, Card, CardHeader, Num, ReasonModal } from '@foodcook/ui';
import { L } from '../config/labels';
import type { DraftDiff } from '../libs/diff';
import type { QuoteCalc } from '../types';
import ChangeList from './ChangeList';
import SummaryLedger from './SummaryLedger';

interface Props {
  calc: QuoteCalc;
  diff: DraftDiff | null;
  readOnly: boolean;
  submitting: boolean;
  franchiseName: string;
  onFixIssues: () => void;
  onSubmit: (memo: string) => void;
  comments?: Record<string, string>;
}

export default function ReviewStep({
  calc,
  diff,
  readOnly,
  submitting,
  franchiseName,
  onFixIssues,
  onSubmit,
  comments,
}: Props) {
  const [open, setOpen] = useState(false);
  const errors = calc.totals.quote.excluded + calc.totals.extra.excluded;
  const changed = !!diff && (diff.lines.length > 0 || diff.common.length > 0);
  const billBefore = diff?.before.totals.quote.final ?? 0;
  const billAfter = calc.totals.quote.final;
  const blockReason = readOnly
    ? '지금은 고칠 수 없는 상태입니다'
    : errors
      ? `${L.needsFix} ${errors}건을 먼저 고쳐야 합니다`
      : !changed
        ? '바뀐 내용이 없습니다'
        : undefined;

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader
          title="한 달 예상 금액 (견적서 상품)"
          subtitle="최근 90일 매장 주문으로 계산한 예상치입니다. 승인 전까지는 실제 가격이 바뀌지 않습니다."
        />
        <SummaryLedger totals={calc.totals.quote} />
      </Card>

      <Card>
        <CardHeader
          title="바뀐 내용"
          count={diff ? `${diff.lines.length}개 상품` : undefined}
          subtitle="지금 적용 중인 내용과 비교했습니다. 관리자도 이 화면을 보고 결재합니다."
          action={
            changed && (
              <span className="t-body-13 text-fg-muted">
                한 달 청구액 <Num value={billBefore} unit="원" /> →{' '}
                <Num value={billAfter} unit="원" strong /> (
                <Num value={billAfter - billBefore} unit="원" signed />)
              </span>
            )
          }
        />
        {diff && <ChangeList diff={diff} highlight={comments} />}
      </Card>

      {errors > 0 && !readOnly && (
        <Banner
          tone="error"
          action={
            <button type="button" onClick={onFixIssues}>
              고치러 가기
            </button>
          }
        >
          {L.needsFix} {errors}건이 있어 결재 요청을 할 수 없습니다. 해당 상품은 합계에서도 빠져
          있습니다.
        </Banner>
      )}

      <div className="flex items-center justify-end gap-3">
        {blockReason && <span className="t-body-13 text-fg-muted">{blockReason}</span>}
        <Button
          size="xl"
          variant="primary"
          icon={Send}
          disabled={!!blockReason}
          loading={submitting}
          onClick={() => setOpen(true)}
        >
          결재 요청
        </Button>
      </div>

      <ReasonModal
        open={open}
        onOpenChange={setOpen}
        approval
        tone="primary"
        title={`결재 요청 · ${franchiseName} 견적서`}
        description="관리자가 승인해야 적용됩니다. 요청한 뒤에는 결과가 나올 때까지 고칠 수 없습니다."
        confirmLabel="결재 요청"
        minLength={2}
        placeholder="관리자에게 남길 말 — 예: 12월 단가 인상 반영, 백마진 상품 계산서 매입가 입력"
        loading={submitting}
        onConfirm={(memo) => {
          onSubmit(memo);
          setOpen(false);
        }}
      >
        <p className="t-body-13 text-fg-body">
          바뀐 상품 {diff?.lines.length ?? 0}개 · 한 달 청구액 <Num value={billBefore} unit="원" />{' '}
          → <Num value={billAfter} unit="원" strong />
        </p>
      </ReasonModal>
    </div>
  );
}
