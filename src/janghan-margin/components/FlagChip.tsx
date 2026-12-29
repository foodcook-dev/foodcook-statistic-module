// 상태 칩 — 마우스를 올리거나 키보드로 고르면 뜻(FLAG.help)이 툴팁으로 뜬다
import { Chip, Tooltip } from '@foodcook/ui';
import { FLAG } from '../config/labels';
import type { Flag } from '../types';

export default function FlagChip({ flag }: { flag: Flag }) {
  const f = FLAG[flag];
  return (
    <Tooltip content={f.help}>
      <span tabIndex={0} className="inline-flex rounded-full">
        {f.tone === 'violet' || f.tone === 'teal' ? (
          <Chip className={`chip-${f.tone}`}>{f.label}</Chip>
        ) : (
          <Chip tone={f.tone}>{f.label}</Chip>
        )}
      </span>
    </Tooltip>
  );
}
