// 브랜드 고르기 — 브랜드가 많아 검색칸이 있는 드롭다운. 모양은 cook-ui Select(sm)와 맞춘다
// cook-ui 에 검색 드롭다운이 없어, 표시 필터(FlagFilter)처럼 고르는 창을 body 에 띄운다(portal)
// 공백을 무시하고 부분 일치로 거른다. ↑↓ 로 옮기고 Enter 로 고르며 Esc 로 닫는다
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';
import { SearchInput } from '@foodcook/ui';

const PANEL_W = 288;
const ALL = 'all';
const norm = (s: string) => s.replace(/\s+/g, '').toLowerCase();

export default function BrandPicker({
  value,
  onChange,
  brands,
  className = 'w-56',
}: {
  /** 'all' 이면 브랜드 전체 */
  value: string;
  onChange: (brand: string) => void;
  brands: string[];
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);

  /** 검색어로 거른 목록 — 검색어가 없을 때만 「브랜드 전체」를 맨 위에 둔다 */
  const options = useMemo(() => {
    const k = norm(q);
    const hit = k ? brands.filter((b) => norm(b).includes(k)) : brands;
    return k ? hit : [ALL, ...hit];
  }, [brands, q]);

  const close = () => {
    setOpen(false);
    setQ('');
    btn.current?.focus();
  };
  const pick = (v: string) => {
    onChange(v);
    close();
  };

  // 열 때 지금 고른 브랜드에 커서를 둔다
  useEffect(() => {
    if (open) setActive(Math.max(0, options.indexOf(value)));
    // 열 때만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  // 검색어를 바꾸면 첫 줄로
  useEffect(() => setActive(0), [q]);

  // 버튼 바로 아래에 띄운다 — 화면 오른쪽을 넘으면 안쪽으로
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const r = btn.current?.getBoundingClientRect();
      if (!r) return;
      setPos({
        top: r.bottom + 4,
        left: Math.max(8, Math.min(r.left, window.innerWidth - PANEL_W - 8)),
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

  // 바깥을 누르면 닫는다
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!panel.current?.contains(t) && !btn.current?.contains(t)) {
        setOpen(false);
        setQ('');
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  // 커서 줄이 보이게 스크롤
  useEffect(() => {
    list.current
      ?.querySelector<HTMLElement>(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => Math.min(options.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (options[active]) pick(options[active]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      close();
    }
  };

  const label = value === ALL ? '브랜드 전체' : value;

  return (
    <>
      <button
        ref={btn}
        type="button"
        aria-label="브랜드"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={(e) => {
          if (!open && (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            setOpen(true);
          }
        }}
        className={`border-line bg-surface t-caption-12 text-fg-strong hover:border-line-strong focus-visible:border-line-focus inline-flex h-7.5 items-center justify-between gap-2 rounded-sm border px-2.5 focus-visible:outline-none ${className}`}
      >
        <span className="truncate">{label}</span>
        <ChevronDown size={14} className="text-fg-muted shrink-0" aria-hidden />
      </button>
      {open &&
        pos &&
        createPortal(
          <div
            ref={panel}
            role="dialog"
            aria-label="브랜드 고르기"
            style={{ top: pos.top, left: pos.left, width: PANEL_W }}
            className="bg-surface border-line-subtle fixed z-50 flex flex-col gap-2 rounded-sm border p-2 shadow-md"
          >
            <SearchInput
              size="sm"
              autoFocus
              placeholder="브랜드 찾기"
              aria-label="브랜드 찾기"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onClear={() => setQ('')}
              onKeyDown={onKey}
            />
            <ul
              ref={list}
              role="listbox"
              aria-label="브랜드"
              className="flex max-h-72 flex-col overflow-y-auto"
            >
              {options.length === 0 && (
                <li className="t-body-13 text-fg-muted px-2 py-3 text-center">
                  찾는 브랜드가 없습니다
                </li>
              )}
              {options.map((b, i) => {
                const selected = b === value;
                return (
                  <li
                    key={b}
                    role="option"
                    aria-selected={selected}
                    data-index={i}
                    onMouseEnter={() => setActive(i)}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => pick(b)}
                    className={`t-body-13 flex cursor-pointer items-center justify-between gap-2 rounded-sm px-2 py-1.5 ${
                      i === active ? 'bg-row-hover' : ''
                    } ${selected ? 'text-fg-brand-strong font-semibold' : 'text-fg-body'}`}
                  >
                    <span className="truncate">{b === ALL ? '브랜드 전체' : b}</span>
                    {selected && <Check size={14} className="shrink-0" aria-hidden />}
                  </li>
                );
              })}
            </ul>
            <p className="t-caption-12 text-fg-muted px-1">
              {q ? `${options.length}개 찾음` : `브랜드 ${brands.length}개`}
            </p>
          </div>,
          document.body,
        )}
    </>
  );
}
