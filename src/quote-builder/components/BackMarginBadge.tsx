// 백마진 표시 — 보라색 알약. 주황(수정 칸) · 빨강(경고) · 파랑(최종 견적가)과 겹치지 않는 색
import type { ReactNode } from 'react';
import { Tooltip } from '@foodcook/ui';

export default function BackMarginBadge({
  children = '백',
  tip,
}: {
  children?: ReactNode;
  tip?: ReactNode;
}) {
  const pill = (
    <span
      tabIndex={tip ? 0 : undefined}
      aria-label={typeof children === 'string' && children === '백' ? '백마진 상품' : undefined}
      className="bg-chart-5 text-fg-on-brand t-caption-12 inline-flex h-5 shrink-0 items-center rounded-full px-2 font-semibold"
    >
      {children}
    </span>
  );
  return tip ? <Tooltip content={tip}>{pill}</Tooltip> : pill;
}
