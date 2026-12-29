// 쉬운 말 + ⓘ 툴팁(무엇인지 + 숫자 예시) — 영수증 · 정보 줄 · 카드 제목에 쓴다
import type { ReactNode } from 'react';
import { Tooltip } from '@foodcook/ui';
import { Info } from 'lucide-react';

export default function TermLabel({ label, help }: { label: ReactNode; help: string }) {
  return (
    <Tooltip content={help}>
      <span tabIndex={0} className="inline-flex items-center gap-1">
        {label}
        <Info className="text-fg-muted size-3.5 shrink-0" aria-hidden />
      </span>
    </Tooltip>
  );
}
