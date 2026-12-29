// 적용 중 내용 ↔ 요청안 비교 — 결재 화면 · 확인 단계가 쓴다
import { FEE_MODE, PRICE_MODE, SETTINGS_LABEL } from '../config/labels';
import type { FeeKind, FeeSetting, PriceDefault, QuoteDraft, QuoteLine, SalesData } from '../types';
import { calcQuote, linePrice, priceDefaultOf, resolveLine } from './calc';

const won = (v: number | null | undefined) =>
  v == null ? '없음' : `${v.toLocaleString('ko-KR')}원`;

/** 견적가 기본값 요약 — "기본가 할인 5%" · "기본가 그대로" */
export function describePriceDefault(d: PriceDefault): string {
  const m = PRICE_MODE[d.mode];
  if (d.mode === 'no_discount') return m.label;
  return d.value == null ? `${m.short} (값 없음)` : `${m.short} ${d.value}%`;
}

export function describePrice(l: QuoteLine, def?: PriceDefault): string {
  if (l.mode === 'inherit')
    return def ? `기본값(${describePriceDefault(def)})` : PRICE_MODE.inherit.label;
  const m = PRICE_MODE[l.mode];
  if (l.mode === 'fixed_price') return won(l.value);
  if (l.mode === 'fixed_discount' || l.mode === 'fixed_margin')
    return l.value == null ? `${m.short} (값 없음)` : `${m.short} ${l.value}%`;
  return m.label;
}

export function describeFee(s: FeeSetting, def?: FeeSetting): string {
  if (s.mode === 'inherit') return def ? `기본값(${describeFee(def)})` : FEE_MODE.inherit;
  if (s.mode === 'none') return '없음';
  if (s.value == null) return '값 없음';
  return s.mode === 'rate' ? `${s.value}%` : `개당 ${s.value.toLocaleString('ko-KR')}원`;
}

export interface FieldChange {
  field: string;
  before: string;
  after: string;
}

export interface LineChange {
  lineId: string;
  name: string;
  extra: boolean;
  fields: FieldChange[];
  /** 한 달 예상 청구액(이 줄) */
  billBefore: number | null;
  billAfter: number | null;
}

export interface DraftDiff {
  lines: LineChange[];
  common: FieldChange[];
  before: ReturnType<typeof calcQuote>;
  after: ReturnType<typeof calcQuote>;
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export function diffDrafts(
  base: QuoteDraft,
  next: QuoteDraft,
  sales: SalesData | undefined,
): DraftDiff {
  const before = calcQuote(base, sales);
  const after = calcQuote(next, sales);
  const common: FieldChange[] = [];
  if (!same(priceDefaultOf(base), priceDefaultOf(next)))
    common.push({
      field: '견적가 기본값',
      before: describePriceDefault(priceDefaultOf(base)),
      after: describePriceDefault(priceDefaultOf(next)),
    });
  for (const k of ['logistics', 'incentive'] as FeeKind[]) {
    if (!same(base.feeDefaults[k], next.feeDefaults[k]))
      common.push({
        field: k === 'logistics' ? '물류수수료 기본값' : '본사 장려금 기본값',
        before: describeFee(base.feeDefaults[k]),
        after: describeFee(next.feeDefaults[k]),
      });
  }
  if (base.settings.basis !== next.settings.basis)
    common.push({
      field: SETTINGS_LABEL.basis.title,
      before: SETTINGS_LABEL.basis[base.settings.basis],
      after: SETTINGS_LABEL.basis[next.settings.basis],
    });
  if (base.settings.rounding !== next.settings.rounding)
    common.push({
      field: SETTINGS_LABEL.rounding.title,
      before: SETTINGS_LABEL.rounding[base.settings.rounding],
      after: SETTINGS_LABEL.rounding[next.settings.rounding],
    });

  const lines: LineChange[] = [];
  for (const l of next.lines) {
    const b = base.lines.find((x) => x.id === l.id);
    if (!b) continue;
    const fields: FieldChange[] = [];
    if (b.mode !== l.mode || b.value !== l.value) {
      fields.push({
        field: '가격 설정',
        before: describePrice(b, priceDefaultOf(base)),
        after: describePrice(l, priceDefaultOf(next)),
      });
      const pb = linePrice(resolveLine(b, priceDefaultOf(base)));
      const pa = linePrice(resolveLine(l, priceDefaultOf(next)));
      if (pb !== pa && l.mode !== 'fixed_price')
        fields.push({ field: '견적가', before: won(pb), after: won(pa) });
    }
    if (b.purchase !== l.purchase)
      fields.push({ field: '매입가', before: won(b.purchase), after: won(l.purchase) });
    if (b.invoicePurchase !== l.invoicePurchase || b.invoiceMemo !== l.invoiceMemo)
      fields.push({
        field: '계산서 매입가',
        before:
          b.invoicePurchase == null
            ? '같음(입력 없음)'
            : `${won(b.invoicePurchase)}${b.invoiceMemo ? ` · ${b.invoiceMemo}` : ''}`,
        after:
          l.invoicePurchase == null
            ? '같음(입력 없음)'
            : `${won(l.invoicePurchase)}${l.invoiceMemo ? ` · ${l.invoiceMemo}` : ''}`,
      });
    if (JSON.stringify(b.costOverride) !== JSON.stringify(l.costOverride))
      fields.push({
        field: '정산가 지정',
        before: describeOverride(b),
        after: describeOverride(l),
      });
    for (const k of ['logistics', 'incentive'] as FeeKind[])
      if (!same(b[k], l[k]))
        fields.push({
          field: k === 'logistics' ? '물류수수료' : '본사 장려금',
          before: describeFee(b[k], base.feeDefaults[k]),
          after: describeFee(l[k], next.feeDefaults[k]),
        });
    if (fields.length)
      lines.push({
        lineId: String(l.id),
        name: l.name,
        extra: false,
        fields,
        billBefore: before.lines[String(l.id)]?.lineTotal ?? null,
        billAfter: after.lines[String(l.id)]?.lineTotal ?? null,
      });
  }
  for (const x of next.extras) {
    const b = base.extras.find((e) => e.productId === x.productId);
    if (!b) continue;
    const fields: FieldChange[] = [];
    for (const k of ['logistics', 'incentive'] as FeeKind[])
      if (!same(b[k], x[k]))
        fields.push({
          field: k === 'logistics' ? '물류수수료' : '본사 장려금',
          before: describeFee(b[k], base.feeDefaults[k]),
          after: describeFee(x[k], next.feeDefaults[k]),
        });
    if (fields.length)
      lines.push({
        lineId: `x${x.productId}`,
        name: x.name,
        extra: true,
        fields,
        billBefore: before.extras[`x${x.productId}`]?.lineTotal ?? null,
        billAfter: after.extras[`x${x.productId}`]?.lineTotal ?? null,
      });
  }
  return { lines, common, before, after };
}

export const draftsEqual = (a: QuoteDraft | null | undefined, b: QuoteDraft | null | undefined) =>
  !!a && !!b && same(a, b);

/** 손해 판매(견적가 < 실제 매입가) 상품 — 결재함이 무엇이 손해인지 보여 줄 때 쓴다 */
export interface LossItem {
  lineId: string;
  name: string;
  price: number;
  purchase: number;
  /** 이번 요청으로 새로 손해가 됨(적용 중에는 손해 아님) */
  isNew: boolean;
  /** 이번 요청에서 바뀐 상품 */
  changed: boolean;
}

const isLoss = (r?: { issues: { code: string }[] }) =>
  !!r?.issues.some((i) => i.code.startsWith('역마진'));

export function lossItems(next: QuoteDraft, diff: DraftDiff): LossItem[] {
  const changed = new Set(diff.lines.map((l) => l.lineId));
  return next.lines
    .filter((l) => l.purchase && isLoss(diff.after.lines[l.id]))
    .map((l) => ({
      lineId: String(l.id),
      name: l.name,
      price: diff.after.lines[l.id].price ?? 0,
      purchase: l.purchase!,
      isNew: !isLoss(diff.before.lines[l.id]),
      changed: changed.has(String(l.id)),
    }))
    .sort(
      (a, b) => Number(b.isNew) - Number(a.isNew) || a.price - a.purchase - (b.price - b.purchase),
    );
}

/** 정산가 지정 한 줄 설명 — 결재 비교용 */
function describeOverride(l: QuoteLine) {
  const c = l.costOverride;
  if (!c) return '없음';
  const actual =
    c.how === 'yield'
      ? `실제 원가 (${won(c.rawCost)} + 손질비 ${won(c.processingCost)}) ÷ ${c.units ?? '?'}개 = ${won(l.purchase)}`
      : `실제 원가 ${won(l.purchase)}(ERP 그대로)`;
  const settle = `본사에 보여 주는 매입가 ${c.settle == null ? '실제 원가와 같음' : won(c.settle)}`;
  return `${c.exclusive ? '전용상품 · ' : ''}${actual} · ${settle}`;
}
