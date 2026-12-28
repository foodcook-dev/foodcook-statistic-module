// 상품 한 줄의 물류수수료 · 본사 장려금 바꾸기 — 표의 수수료 칸을 누르면 그 칸 바로 위에 뜬다(폰은 아래 시트)
// 숫자를 고쳐 Enter 하면 바로 바뀐다. 방식 · 값을 바꾸는 동안 이 상품 숫자로 미리 계산해 보여 준다.
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { Button, DerivedAmount, Num, Segmented, Sheet } from '@foodcook/ui';
import { useIsMobile } from '@foodcook/ui/hooks';
import { FEE_KIND, FEE_MODE } from '../config/labels';
import { calcLine } from '../libs/calc';
import { describeFee } from '../libs/diff';
import type { FeeKind, FeeMode, FeeSetting, QuoteDraft, QuoteLine } from '../types';
import FeeValueInput from './FeeValueInput';
import { focusFeeCell, neighborFeeCell } from './fee-cell-nav';

const MODES: FeeMode[] = ['inherit', 'rate', 'amount', 'none'];
const unitOf = (m: FeeMode) => (m === 'rate' ? '%' : m === 'amount' ? '원' : null);
const GAP = 6; // 칸과 패널 사이
const EDGE = 8; // 화면 가장자리 여백

export interface FeeEditTarget {
  line: QuoteLine;
  kind: FeeKind;
  /** 누른 칸 — 패널을 이 칸 위에 붙인다 */
  anchor?: HTMLElement | null;
  /** 칸에서 숫자를 쳐서 열었는지 — 값 칸으로 바로 열고, 친 글자는 브라우저가 그대로 넣는다 */
  typing?: boolean;
}

type ApplyFn = (lineId: number, kind: FeeKind, s: FeeSetting) => void;

export default function FeeEditDialog({
  target,
  draft,
  onClose,
  onApply,
}: {
  target: FeeEditTarget | null;
  draft: QuoteDraft;
  onClose: () => void;
  onApply: ApplyFn;
}) {
  const mobile = useIsMobile();
  // 열 때마다 지금 값으로 새로 시작한다
  const key = target ? `${target.line.id}-${target.kind}` : 'none';

  if (mobile) {
    return (
      <Sheet
        open={!!target}
        onOpenChange={(o) => !o && onClose()}
        title={target ? `${FEE_KIND[target.kind]} 바꾸기` : ''}
        description={target?.line.name}
      >
        {target ? (
          <FeeForm
            key={key}
            target={target}
            draft={draft}
            mobile
            onClose={onClose}
            onApply={onApply}
          />
        ) : (
          <span />
        )}
      </Sheet>
    );
  }
  if (!target?.anchor) return null;
  return <FeePopover key={key} target={target} draft={draft} onClose={onClose} onApply={onApply} />;
}

// 칸 위에 붙는 작은 패널 — 칸이 화면 위쪽이라 자리가 없으면 아래에 붙는다
function FeePopover({
  target,
  draft,
  onClose,
  onApply,
}: {
  target: FeeEditTarget;
  draft: QuoteDraft;
  onClose: () => void;
  onApply: ApplyFn;
}) {
  const anchor = target.anchor!;
  const panel = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<CSSProperties>({ top: 0, left: 0, opacity: 0 });

  // Esc · 취소 · 적용으로 닫을 때는 누른 칸으로 포커스를 돌려준다(키보드로 다음 칸 이어서 고치기)
  const close = () => {
    onClose();
    anchor.focus();
  };
  // 위 · 아래 줄의 같은 칸으로 넘어가 바로 연다(표 계산기처럼 Enter 로 죽 내려가며 고치기)
  const move = (dir: 'up' | 'down') => {
    const next = neighborFeeCell(anchor, dir);
    if (!next) return close();
    onClose();
    focusFeeCell(next);
    next.click();
  };

  useLayoutEffect(() => {
    const place = () => {
      const r = anchor.getBoundingClientRect();
      const el = panel.current;
      if (!el) return;
      // 칸이 표 스크롤로 화면 밖에 나가면 닫는다
      if (r.bottom < 0 || r.top > window.innerHeight) return onClose();
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      const up = r.top - GAP - h >= EDGE;
      const left = Math.min(Math.max(EDGE, r.right - w), window.innerWidth - w - EDGE);
      setPos({ top: up ? r.top - GAP - h : r.bottom + GAP, left });
    };
    place();
    // 안의 내용(오류 문구 등)으로 높이가 바뀌어도 따라간다
    const ro = new ResizeObserver(place);
    if (panel.current) ro.observe(panel.current);
    window.addEventListener('scroll', place, true);
    window.addEventListener('resize', place);
    return () => {
      ro.disconnect();
      window.removeEventListener('scroll', place, true);
      window.removeEventListener('resize', place);
    };
  }, [anchor, onClose]);

  // 바깥을 누르거나 Esc 면 닫는다(누른 칸 자체는 칸의 onClick 이 처리)
  useEffect(() => {
    const down = (e: PointerEvent) => {
      const t = e.target as Node;
      if (panel.current?.contains(t) || anchor.contains(t)) return;
      onClose();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
        anchor.focus();
      }
    };
    document.addEventListener('pointerdown', down, true);
    document.addEventListener('keydown', key, true);
    return () => {
      document.removeEventListener('pointerdown', down, true);
      document.removeEventListener('keydown', key, true);
    };
  }, [anchor, onClose]);

  return createPortal(
    <div
      ref={panel}
      role="dialog"
      aria-label={`${target.line.name} ${FEE_KIND[target.kind]} 바꾸기`}
      style={{ position: 'fixed', ...pos }}
      className="border-line-subtle bg-surface animate-fade-in z-50 w-80 rounded-md border p-3 shadow-lg"
    >
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <span className="t-body-13 text-fg-strong font-semibold">
          {FEE_KIND[target.kind]} 바꾸기
        </span>
        <span className="t-caption-12 text-fg-muted truncate">{target.line.name}</span>
      </div>
      <FeeForm
        target={target}
        draft={draft}
        mobile={false}
        onClose={close}
        onApply={onApply}
        onMove={move}
      />
    </div>,
    document.body,
  );
}

function FeeForm({
  target,
  draft,
  mobile,
  onClose,
  onApply,
  onMove,
}: {
  target: FeeEditTarget;
  draft: QuoteDraft;
  mobile: boolean;
  onClose: () => void;
  onApply: ApplyFn;
  /** 패널에서만 — 적용하고 위 · 아래 줄로 */
  onMove?: (dir: 'up' | 'down') => void;
}) {
  const { line, kind, typing } = target;
  const cur = line[kind];
  const def = draft.feeDefaults[kind];
  // 기본값을 따르는 칸은 기본값과 같은 방식(% · 원)의 빈 칸으로 연다 — 숫자만 치면 이 상품만 따로 정해진다
  const fromInherit = cur.mode === 'inherit' && !!unitOf(def.mode);
  // 숫자를 쳐서 열었으면 값이 있는 방식(지금 방식 → 기본값 방식 → %)으로 연다 — 값은 전체 선택돼 친 숫자로 바뀐다
  const typeMode: FeeMode = unitOf(cur.mode) ? cur.mode : unitOf(def.mode) ? def.mode : 'rate';
  const [mode, setMode] = useState<FeeMode>(typing ? typeMode : fromInherit ? def.mode : cur.mode);
  const [value, setValue] = useState<number | null>(
    unitOf(cur.mode) && (!typing || typeMode === cur.mode) ? cur.value : null,
  );
  const unit = unitOf(mode);
  const compact = !mobile;

  const next: FeeSetting = { mode, value: unit ? value : null };
  const missing = !!unit && value == null;
  const tooBig = mode === 'rate' && value != null && value > 100;
  const same = cur.mode === next.mode && (cur.value ?? null) === (next.value ?? null);

  // 이 상품 숫자로 미리 계산(수량은 상관없어 0)
  const before = calcLine(line, draft, 0);
  const after = missing || tooBig ? null : calcLine({ ...line, [kind]: next }, draft, 0);

  // 바꾼 값을 넣는다 — 넣을 수 없는 값(비었음 · 100% 넘음)이면 false 로 그 자리에 머문다
  const commit = () => {
    // 기본값 칸을 열고 아무것도 안 넣었으면 그대로 둔다
    if (missing && cur.mode === 'inherit') return true;
    if (missing || tooBig) return false;
    if (!same) onApply(line.id, kind, next);
    return true;
  };
  const apply = () => commit() && onClose();
  const go = (dir: 'up' | 'down') => commit() && (onMove ? onMove(dir) : onClose());

  return (
    <form
      className={compact ? 'flex flex-col gap-3' : 'flex flex-col gap-4'}
      onSubmit={(e) => {
        e.preventDefault();
        apply();
      }}
      // 값 칸에서: Enter 적용 후 아랫줄(Shift+Enter 윗줄), ↑ · ↓ 도 적용하고 옮긴다(한글 조합 중은 넘긴다)
      onKeyDown={(e) => {
        if (e.nativeEvent.isComposing || !(e.target instanceof HTMLInputElement)) return;
        if (e.key === 'Enter') {
          e.preventDefault();
          if (onMove) go(e.shiftKey ? 'up' : 'down');
          else apply();
        } else if (onMove && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
          e.preventDefault();
          go(e.key === 'ArrowDown' ? 'down' : 'up');
        }
      }}
    >
      <span className="t-caption-12 text-fg-muted">
        지금 {describeFee(cur, def)} · 견적서 기본값 {describeFee(def)}
      </span>

      <Segmented
        size={compact ? 'sm' : 'md'}
        aria-label="방식"
        value={mode}
        onChange={(m) => {
          setMode(m);
          // 방식을 바꾸면 값은 비운다(% ↔ 원 단위가 달라서) — 원래 방식으로 돌아오면 원래 값
          setValue(m === cur.mode ? cur.value : null);
          // 값이 없는 방식(기본값 따르기 · 없음)은 고르는 즉시 적용 — 패널에서만
          if (compact && !unitOf(m)) {
            if (m !== cur.mode) onApply(line.id, kind, { mode: m, value: null });
            onClose();
          }
        }}
        items={MODES.map((m) => ({ value: m, label: FEE_MODE[m] }))}
      />

      {unit && (
        <FeeValueInput
          // 방식을 고르면 바로 값을 넣을 수 있게 — 열자마자 지금 값이 선택돼 있어 그대로 덮어쓴다
          key={mode}
          autoFocus
          onFocus={(e) => e.currentTarget.select()}
          size={compact ? 'sm' : 'md'}
          aria-label={`${FEE_KIND[kind]} 값`}
          value={value}
          onValueChange={setValue}
          suffix={unit}
          placeholder={
            def.mode === mode && def.value != null
              ? `기본 ${def.value}`
              : mode === 'rate'
                ? '예: 3.5'
                : '예: 100'
          }
          error={tooBig ? '100% 를 넘을 수 없습니다' : undefined}
        />
      )}
      {mode === 'inherit' && !compact && (
        <p className="t-body-13 text-fg-muted">
          위 견적서 기본값({describeFee(def)})을 따릅니다. 기본값을 바꾸면 이 상품도 같이 바뀝니다.
        </p>
      )}

      {/* 미리 계산 — 이 상품의 수수료 · 최종 견적가가 어떻게 바뀌는지 */}
      <div className={`bg-muted flex flex-col rounded-md ${compact ? 'gap-1 p-2' : 'gap-2 p-3'}`}>
        <div className="t-body-13 text-fg-muted flex items-center justify-between gap-3">
          <span>{FEE_KIND[kind]}</span>
          <span className="inline-flex items-center gap-2">
            <Num value={before[kind].amount} unit="원" signed />
            <span aria-hidden>→</span>
            {after ? (
              <DerivedAmount
                className="text-fg-brand-strong font-semibold"
                value={after[kind].amount}
                signed
                formula={after[kind].formula}
              />
            ) : (
              <span className="text-fg-muted">값을 넣어 주십시오</span>
            )}
          </span>
        </div>
        <div className="t-body-13 text-fg-muted flex items-center justify-between gap-3">
          <span>최종 견적가</span>
          <span className="inline-flex items-center gap-2">
            <Num value={before.final} unit="원" />
            <span aria-hidden>→</span>
            {after ? (
              <span className="text-fg-strong font-semibold">
                <Num value={after.final} unit="원" />
              </span>
            ) : (
              <span className="text-fg-muted">–</span>
            )}
          </span>
        </div>
        {after?.[kind].formula && (
          <span className="t-caption-12 text-fg-muted">{after[kind].formula}</span>
        )}
      </div>

      {compact ? (
        <div className="flex items-center justify-between gap-2">
          <span className="t-caption-12 text-fg-muted">
            Enter 적용·다음 줄 · ↑↓ 이동 · Esc 닫기
          </span>
          <div className="flex gap-1">
            <Button type="button" size="sm" variant="ghost" onClick={onClose}>
              취소
            </Button>
            <Button type="submit" size="sm" variant="primary" disabled={missing || tooBig || same}>
              적용
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            취소
          </Button>
          <Button type="submit" variant="primary" disabled={missing || tooBig || same}>
            적용
          </Button>
        </div>
      )}
    </form>
  );
}
