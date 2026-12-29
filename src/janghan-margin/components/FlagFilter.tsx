// 품목별 표 「표시」 필터 — 노션 다중 선택 필터처럼 「표시」 칸 머리의 필터 아이콘을 눌러 뱃지를 고른다
// "하나라도 붙은 상품"(포함) · "붙지 않은 상품"(제외) 두 가지로 거르고, 고른 뱃지는 표 위에 칩으로 남아 × 로 푼다
// 표는 가로 · 세로로 스크롤되어 안에 두면 잘리므로, 고르는 창은 body 에 띄운다(portal)
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ListFilter, X } from 'lucide-react';
import { Checkbox, RadioGroup } from '@foodcook/ui';
import { FLAG, FLAG_FILTER } from '../config/labels';
import FlagChip from './FlagChip';
import type { Flag } from '../types';

export type FlagMode = 'any' | 'none';
export type FlagSel = { selected: Flag[]; mode: FlagMode };

const PANEL_W = 288;

/** 「표시」 칸 머리 — 글자 + 필터 아이콘(고른 게 있으면 개수) */
export function FlagFilterHeader({
  options,
  value,
  onChange,
}: {
  /** 고를 수 있는 표시와 그 표시가 붙은 상품 수 */
  options: { flag: Flag; count: number }[];
  value: FlagSel;
  onChange: (next: FlagSel) => void;
}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const { selected, mode } = value;

  // 아이콘 바로 아래에 띄운다 — 화면 오른쪽을 넘으면 안쪽으로
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const r = btn.current?.getBoundingClientRect();
      if (!r) return;
      setPos({
        top: r.bottom + 4,
        left: Math.max(8, Math.min(r.right - PANEL_W, window.innerWidth - PANEL_W - 8)),
      });
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open]);

  // 바깥을 누르거나 Esc 를 누르면 닫는다
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!panel.current?.contains(t) && !btn.current?.contains(t)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      btn.current?.focus();
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const toggle = (f: Flag, on: boolean) =>
    onChange({ mode, selected: on ? [...selected, f] : selected.filter((x) => x !== f) });
  const active = selected.length > 0;

  return (
    <span className="inline-flex items-center gap-1">
      {FLAG_FILTER.button}
      <button
        ref={btn}
        type="button"
        aria-label={FLAG_FILTER.panel}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        className={`hover:bg-row-hover focus-visible:ring-line-brand inline-flex items-center gap-0.5 rounded-sm px-1 py-0.5 focus-visible:ring-2 focus-visible:outline-none ${
          active ? 'text-fg-brand-strong' : 'text-fg-muted'
        }`}
      >
        <ListFilter size={14} aria-hidden />
        {active && <span className="t-caption-12 font-semibold">{selected.length}</span>}
      </button>
      {open &&
        pos &&
        createPortal(
          <div
            ref={panel}
            role="dialog"
            aria-label={FLAG_FILTER.panel}
            style={{ top: pos.top, left: pos.left, width: PANEL_W }}
            className="bg-surface border-line-subtle fixed z-50 flex flex-col gap-3 rounded-md border p-3 shadow-lg"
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
            {active && (
              <button
                type="button"
                onClick={() => onChange({ selected: [], mode })}
                className="t-caption-12 text-fg-muted hover:text-fg-strong w-fit underline"
              >
                {FLAG_FILTER.clear}
              </button>
            )}
          </div>,
          document.body,
        )}
    </span>
  );
}

/** 표 위 — 고른 뱃지 칩(× 로 하나씩 풀기) + 남은 개수. 고른 게 없으면 그리지 않는다 */
export function FlagFilterChips({
  value,
  onChange,
  shown,
  total,
}: {
  value: FlagSel;
  onChange: (next: FlagSel) => void;
  shown: number;
  total: number;
}) {
  const { selected, mode } = value;
  if (!selected.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="t-caption-12 text-fg-muted">
        {mode === 'any' ? FLAG_FILTER.anyShort : FLAG_FILTER.noneShort}
      </span>
      {selected.map((f) => (
        <button
          key={f}
          type="button"
          aria-label={`${FLAG[f].label} 필터 풀기`}
          onClick={() => onChange({ mode, selected: selected.filter((x) => x !== f) })}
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
    </div>
  );
}
