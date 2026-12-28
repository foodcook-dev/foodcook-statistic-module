// 표의 수수료 칸 사이를 키보드로 옮겨 다니기 — 칸 버튼에 단 data-fee-cell · data-fee-line 으로 찾는다
// 보이는 순서(정렬 · 필터 반영)는 화면의 DOM 순서와 같다.
import type { FeeKind } from '../types';

export type NavDir = 'up' | 'down' | 'left' | 'right';

const KINDS: FeeKind[] = ['logistics', 'incentive'];

export function feeCellAttrs(lineId: number, kind: FeeKind) {
  return { 'data-fee-cell': kind, 'data-fee-line': String(lineId) };
}

export function neighborFeeCell(from: HTMLElement, dir: NavDir): HTMLElement | null {
  const kind = from.dataset.feeCell as FeeKind | undefined;
  if (!kind) return null;
  if (dir === 'left' || dir === 'right') {
    // 물류수수료 ↔ 본사 장려금(같은 줄) — 끝에서는 더 가지 않는다
    const other = KINDS[KINDS.indexOf(kind) + (dir === 'right' ? 1 : -1)];
    if (!other) return null;
    return document.querySelector<HTMLElement>(
      `[data-fee-cell="${other}"][data-fee-line="${from.dataset.feeLine}"]`,
    );
  }
  const cells = [...document.querySelectorAll<HTMLElement>(`[data-fee-cell="${kind}"]`)];
  return cells[cells.indexOf(from) + (dir === 'down' ? 1 : -1)] ?? null;
}

/** 칸으로 포커스 옮기기 — 표 머리에 가리지 않게 가까운 쪽으로만 스크롤 */
export function focusFeeCell(cell: HTMLElement) {
  cell.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  cell.focus({ preventScroll: true });
}
