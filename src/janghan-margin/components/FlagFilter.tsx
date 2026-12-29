// 품목별 표 위 「표시」 필터 — 노션 다중 선택 필터처럼 [+ 표시] 를 눌러 칩을 고르고, 고른 칩은 × 로 하나씩 푼다
// "하나라도 있음"(포함) · "없음"(제외) 두 가지로 거른다
import { useEffect, useRef, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { Button, Checkbox, RadioGroup } from '@foodcook/ui';
import { FLAG, FLAG_FILTER } from '../config/labels';
import FlagChip from './FlagChip';
import type { Flag } from '../types';

export type FlagMode = 'any' | 'none';

export default function FlagFilter({
  options,
  selected,
  mode,
  onChange,
  shown,
  total,
}: {
  /** 고를 수 있는 표시와 그 표시가 붙은 상품 수 */
  options: { flag: Flag; count: number }[];
  selected: Flag[];
  mode: FlagMode;
  onChange: (next: { selected: Flag[]; mode: FlagMode }) => void;
  shown: number;
  total: number;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  // 바깥을 누르거나 Esc 를 누르면 닫는다
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const toggle = (f: Flag, on: boolean) =>
    onChange({ mode, selected: on ? [...selected, f] : selected.filter((x) => x !== f) });

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div ref={box} className="relative">
        <Button
          size="sm"
          variant="secondary"
          icon={Plus}
          aria-expanded={open}
          aria-haspopup="dialog"
          onClick={() => setOpen((v) => !v)}
        >
          {FLAG_FILTER.button}
        </Button>
        {open && (
          <div
            role="dialog"
            aria-label={FLAG_FILTER.panel}
            className="bg-surface border-line-subtle absolute top-full left-0 z-30 mt-1 flex w-72 flex-col gap-3 rounded-md border p-3 shadow-lg"
          >
            <RadioGroup
              aria-label={FLAG_FILTER.modeLabel}
              value={mode}
              onChange={(v) => onChange({ selected, mode: v })}
              options={[
                { value: 'any', label: FLAG_FILTER.any },
                { value: 'none', label: FLAG_FILTER.none },
              ]}
            />
            <ul className="flex max-h-80 flex-col gap-1.5 overflow-y-auto">
              {options.map(({ flag, count }) => (
                <li key={flag} className="flex items-center justify-between gap-2">
                  <Checkbox
                    checked={selected.includes(flag)}
                    onChange={(on) => toggle(flag, on)}
                    label={<FlagChip flag={flag} />}
                  />
                  <span className="t-caption-12 text-fg-muted shrink-0">{count}개</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {selected.length > 0 && (
        <>
          <span className="t-caption-12 text-fg-muted">
            {mode === 'any' ? FLAG_FILTER.anyShort : FLAG_FILTER.noneShort}
          </span>
          {selected.map((f) => (
            <button
              key={f}
              type="button"
              aria-label={`${FLAG[f].label} 필터 풀기`}
              onClick={() => toggle(f, false)}
              className="border-line-subtle hover:bg-row-hover t-caption-12 text-fg-body inline-flex items-center gap-1 rounded-full border py-0.5 pr-1.5 pl-2"
            >
              {FLAG[f].label}
              <X size={12} aria-hidden />
            </button>
          ))}
          <button
            type="button"
            onClick={() => onChange({ selected: [], mode })}
            className="t-caption-12 text-fg-muted hover:text-fg-strong underline"
          >
            {FLAG_FILTER.clear}
          </button>
          <span className="t-caption-12 text-fg-muted">{FLAG_FILTER.result(shown, total)}</span>
        </>
      )}
    </div>
  );
}
