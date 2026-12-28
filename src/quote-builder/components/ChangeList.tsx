// 바뀐 내용 목록 — 확인 단계 · 결재 상세가 같이 쓴다
import type { ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import { Button, Chip, DiffTable, EmptyState, Num } from '@foodcook/ui';
import type { DraftDiff, LineChange } from '../libs/diff';
import BackMarginBadge from './BackMarginBadge';

export function BillChange({ before, after }: { before: number | null; after: number | null }) {
  const d = (after ?? 0) - (before ?? 0);
  return (
    <span className="t-caption-12 text-fg-muted inline-flex items-center gap-1">
      한 달 청구액 <Num value={before} unit="원" /> → <Num value={after} unit="원" strong />
      {d !== 0 && (
        <span className={d > 0 ? 'text-fg-positive' : 'text-fg-negative'}>
          (<Num value={d} unit="원" signed />)
        </span>
      )}
    </span>
  );
}

export default function ChangeList({
  diff,
  renderAction,
  highlight,
  onOpenLine,
  lossIds,
}: {
  diff: DraftDiff;
  /** 줄 오른쪽 — 결재 상세의 "이 줄 수정 요청" */
  renderAction?: (c: LineChange) => ReactNode;
  /** 강조할 줄(반려 때 지목된 줄) */
  highlight?: Record<string, string>;
  /** 견적서의 그 행으로 가기(반려된 마지막 요청일 때) — 견적서 밖 주문 상품은 표에 없어 빠진다 */
  onOpenLine?: (c: LineChange) => void;
  /** 손해 판매(견적가 < 실제 매입가) 상품 — 이름 옆에 표시 */
  lossIds?: Set<string>;
}) {
  if (!diff.lines.length && !diff.common.length)
    return (
      <EmptyState
        kind="nodata"
        title="바뀐 내용이 없습니다"
        description="지금 적용 중인 내용과 같습니다."
        compact
      />
    );

  return (
    <div className="flex flex-col gap-4">
      {diff.common.length > 0 && (
        <div className="flex flex-col gap-2">
          <div className="t-heading-15 text-fg-strong">모든 상품에 적용되는 설정</div>
          <DiffTable
            rows={diff.common.map((c) => ({ field: c.field, before: c.before, after: c.after }))}
          />
        </div>
      )}
      {diff.lines.map((c) => (
        <div
          key={c.lineId}
          className={`flex flex-col gap-2 rounded border p-3 ${
            highlight?.[c.lineId] !== undefined
              ? 'border-line-error bg-error-bg'
              : 'border-line-subtle'
          }`}
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="t-heading-15 text-fg-strong">{c.name}</span>
            {c.extra && (
              <Chip tone="neutral" variant="outline">
                견적서 밖 주문
              </Chip>
            )}
            {c.fields.some((f) => f.field === '계산서 매입가') && (
              <BackMarginBadge>백마진</BackMarginBadge>
            )}
            {lossIds?.has(c.lineId) && <Chip tone="error">손해 판매</Chip>}
            <BillChange before={c.billBefore} after={c.billAfter} />
            {(renderAction || (onOpenLine && !c.extra)) && (
              <div className="ml-auto flex items-center gap-2">
                {renderAction?.(c)}
                {onOpenLine && !c.extra && (
                  <Button
                    size="sm"
                    variant={highlight?.[c.lineId] !== undefined ? 'primary' : 'secondary'}
                    iconRight={ArrowRight}
                    onClick={() => onOpenLine(c)}
                  >
                    견적서에서 고치기
                  </Button>
                )}
              </div>
            )}
          </div>
          <DiffTable
            rows={c.fields.map((f) => ({ field: f.field, before: f.before, after: f.after }))}
          />
          {highlight?.[c.lineId] && (
            <p className="t-body-13 text-error-fg">관리자 코멘트: {highlight[c.lineId]}</p>
          )}
        </div>
      ))}
    </div>
  );
}
