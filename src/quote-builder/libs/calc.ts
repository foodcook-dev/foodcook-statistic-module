// 견적서 계산 — 순수 함수. 규칙 원본은 docs/estimate-ui.md (2 · 3 · 4 · 5 · 6절)
// 마진 · 손해 판매는 "실제 매입가"(purchase)로 계산한다. 계산서 매입가는 표시 · 결재 비교용이다.
import type {
  CalcSettings,
  ExtraLine,
  FeeKind,
  FeeResult,
  FeeSetting,
  LineIssue,
  LineResult,
  PriceDefault,
  QuoteCalc,
  QuoteDraft,
  QuoteLine,
  SalesData,
  SetTotals,
} from '../types';

/** 하한 — 기본가의 11.11% */
export const FLOOR_RATE = 0.1111;
/** 기본가와 차이 경고 기준 % */
export const GAP_WARN = 30;
/** 물류수수료 · 장려금 과다 경고 — 견적가의 20% */
export const FEE_WARN_RATE = 0.2;

const n = (v: number) => Math.round(v).toLocaleString('ko-KR');
/** 부동소수 찌꺼기를 지운다(9000.0000001 → 9000) */
const clean = (v: number) => Math.round(v * 1e6) / 1e6;
/** 10원 올림 */
export const ceil10 = (v: number) => Math.ceil(clean(v) / 10) * 10;
const roundBy = (v: number, r: CalcSettings['rounding']) =>
  r === 'ten' ? ceil10(v) : Math.round(clean(v));
const round1 = (v: number) => Math.round(v * 10) / 10;

/** 견적가 기본값이 없을 때 — 기본가 그대로 */
/** 백마진 상품 — 계산서 매입가를 넣었고 실제 매입가와 다르다 */
export const isBackMargin = (l: Pick<QuoteLine, 'invoicePurchase' | 'purchase'>) =>
  l.invoicePurchase != null && l.invoicePurchase !== l.purchase;

export const DEFAULT_PRICE: PriceDefault = { mode: 'no_discount', value: null };
export const priceDefaultOf = (draft: Pick<QuoteDraft, 'priceDefault'>) =>
  draft.priceDefault ?? DEFAULT_PRICE;
/** 기본값을 따르는 줄(inherit)을 실제 방식으로 바꾼다 */
export function resolveLine<T extends Pick<QuoteLine, 'mode' | 'value'>>(
  line: T,
  def: PriceDefault,
): T {
  return line.mode === 'inherit' ? { ...line, mode: def.mode, value: def.value } : line;
}

/** 가격 설정 → 견적가. 숨김은 null */
export function linePrice(line: Pick<QuoteLine, 'mode' | 'value' | 'listPrice' | 'purchase'>) {
  switch (line.mode) {
    case 'hidden':
    case 'inherit':
      return null;
    case 'no_discount':
      return line.listPrice;
    case 'fixed_margin':
      if (line.value == null || !line.purchase || line.value >= 100) return null;
      return ceil10(line.purchase / (1 - line.value / 100));
    case 'fixed_discount':
      if (line.value == null) return null;
      return ceil10(line.listPrice * (1 - line.value / 100));
    case 'fixed_price':
      return line.value;
  }
}

/** 가격 규칙 오류(저장 막음) */
function priceErrors(line: QuoteLine): LineIssue[] {
  const e = (code: string, text: string): LineIssue => ({
    kind: 'quote',
    level: 'error',
    code,
    text,
  });
  if (line.mode === 'hidden' || line.mode === 'no_discount') return [];
  if (line.value == null) return [e('값 없음', '값을 넣어야 합니다')];
  if (line.mode === 'fixed_margin') {
    if (!line.purchase)
      return [
        e('매입가가 없는 상품 — 마진율 계산 불가', '매입가가 없어서 마진 %로 정할 수 없습니다'),
      ];
    if (line.value >= 100) return [e('마진율 100 이상', '마진은 100% 미만으로 넣어야 합니다')];
  }
  if (line.mode === 'fixed_discount' && (line.value < -50 || line.value >= 50))
    return [e('할인율 범위', '할인은 -50% 이상, 50% 미만으로 넣어야 합니다')];
  return [];
}

/** 견적가 경고 */
function priceIssues(
  price: number,
  listPrice: number,
  purchase: number | null,
  isExtra: boolean,
): LineIssue[] {
  const out: LineIssue[] = [];
  const floor = listPrice * FLOOR_RATE;
  if (!isExtra && price !== 0 && price < floor)
    out.push({
      kind: 'quote',
      level: 'error',
      code: '하한(상품가의 11.11%) 미만 — 저장 차단',
      text: `견적가가 너무 낮습니다 (기본가의 11.11%인 ${n(floor)}원보다 낮음)`,
    });
  if (purchase && price < purchase)
    out.push({
      kind: 'quote',
      level: 'warn',
      code: `역마진 (매입가 ${n(purchase)}원)`,
      text: `매입가 ${n(purchase)}원보다 싸게 팝니다`,
    });
  if (listPrice > 0) {
    const gap = Math.round(((price - listPrice) / listPrice) * 100);
    if (Math.abs(gap) >= GAP_WARN)
      out.push({
        kind: 'quote',
        level: 'warn',
        code: `기본가 대비 ${gap}% 괴리`,
        text: `기본가와 ${Math.abs(gap)}% 차이 납니다`,
      });
    else if (price > listPrice)
      out.push({
        kind: 'quote',
        level: 'warn',
        code: '기본가 초과 — 견적가 우선 정책이라 그대로 노출',
        text: '기본가보다 비싸게 팝니다',
      });
  }
  return out;
}

/** 물류수수료 · 장려금 한 칸 */
export function feeAmount(
  kind: FeeKind,
  own: FeeSetting,
  defaults: Record<FeeKind, FeeSetting>,
  price: number | null,
  purchase: number | null,
  settings: CalcSettings,
): { fee: FeeResult; issues: LineIssue[] } {
  const inherited = own.mode === 'inherit';
  const eff = inherited ? defaults[kind] : own;
  const name = kind === 'logistics' ? '물류수수료' : '본사 장려금';
  const issues: LineIssue[] = [];
  let amount: number | null = 0;
  let formula = '';

  if (eff.mode === 'none' || eff.mode === 'inherit') {
    amount = 0;
    formula = `${name} 없음`;
  } else if (eff.value == null) {
    amount = null;
    issues.push({ kind, level: 'error', code: '값 없음', text: `${name} 값을 넣어야 합니다` });
  } else if (eff.mode === 'amount') {
    amount = eff.value;
    formula = `개당 ${n(eff.value)}원`;
  } else {
    const useBuy = settings.basis === 'purchase';
    if (useBuy && !purchase)
      issues.push({
        kind,
        level: 'warn',
        code: '기준금액=매입가인데 매입가 없음',
        text: `매입가가 없어 ${name}를 0원으로 계산했습니다`,
      });
    const base = (useBuy ? purchase : price) ?? 0;
    const raw = (base * eff.value) / 100;
    amount = roundBy(raw, settings.rounding);
    const r = settings.rounding === 'ten' ? '10원 올림' : '1원 단위';
    formula = `${useBuy ? '매입가' : '견적가'} ${n(base)} × ${eff.value}% = ${clean(raw).toLocaleString('ko-KR')} → ${r} ${n(amount)}`;
  }

  if (amount != null && price != null && amount > price * FEE_WARN_RATE)
    issues.push({
      kind,
      level: 'warn',
      code: '수수료 > 견적가 × 20%',
      text: `${name}가 견적가의 20%를 넘습니다`,
    });

  return { fee: { amount, effective: eff, inherited, formula }, issues };
}

function buildResult(
  key: string,
  price: number | null,
  hidden: boolean,
  baseIssues: LineIssue[],
  logistics: ReturnType<typeof feeAmount>,
  incentive: ReturnType<typeof feeAmount>,
  monthlyQty: number,
  purchase: number | null,
  feesIncluded = false,
): LineResult {
  const issues = [...baseIssues, ...logistics.issues, ...incentive.issues];
  const hasError = issues.some((i) => i.level === 'error');
  const lg = logistics.fee.amount;
  const ic = incentive.fee.amount;
  // 수수료가 견적가에 들어 있으면(지금 ERP 견적서) 최종 견적가 = 견적가, 아니면 견적가 위에 더한다
  const final =
    price != null && lg != null && ic != null && !hasError
      ? feesIncluded
        ? price
        : price + lg + ic
      : null;
  return {
    key,
    price,
    logistics: logistics.fee,
    incentive: incentive.fee,
    final,
    monthlyQty,
    lineTotal: final != null ? Math.round(final * monthlyQty) : null,
    marginRate: price && purchase ? Math.round(((price - purchase) / price) * 1000) / 10 : null,
    issues,
    hasError,
    hidden,
  };
}

export function calcLine(raw: QuoteLine, draft: QuoteDraft, monthlyQty: number): LineResult {
  const line = resolveLine(raw, priceDefaultOf(draft));
  const hidden = line.mode === 'hidden';
  const errs = priceErrors(line);
  const price = errs.length ? null : linePrice(line);
  const issues =
    hidden || price == null
      ? errs
      : [...errs, ...priceIssues(price, line.listPrice, line.purchase, false)];
  const args = [draft.feeDefaults, price, line.purchase, draft.settings] as const;
  return buildResult(
    String(line.id),
    price,
    hidden,
    issues,
    hidden ? emptyFee() : feeAmount('logistics', line.logistics, ...args),
    hidden ? emptyFee() : feeAmount('incentive', line.incentive, ...args),
    monthlyQty,
    line.purchase,
    draft.settings.feesIncluded,
  );
}

const emptyFee = () => ({
  fee: {
    amount: 0,
    effective: { mode: 'none', value: null },
    inherited: false,
    formula: '',
  } as FeeResult,
  issues: [],
});

export function calcExtra(line: ExtraLine, draft: QuoteDraft): LineResult {
  const price = line.rulePrice;
  const args = [draft.feeDefaults, price, line.purchase, draft.settings] as const;
  return buildResult(
    `x${line.productId}`,
    price,
    false,
    priceIssues(price, line.listPrice, line.purchase, true).filter((i) => i.level !== 'error'),
    feeAmount('logistics', line.logistics, ...args),
    feeAmount('incentive', line.incentive, ...args),
    line.monthlyQty,
    line.purchase,
    draft.settings.feesIncluded,
  );
}

/** 한 달 예상 수량 — 판매 이력 없으면 0 */
export const monthlyQtyOf = (sales: SalesData | undefined, productId: number) =>
  round1(sales?.products[String(productId)]?.monthlyQty ?? 0);

type Acc = { est: number; lg: number; ic: number; fin: number; mEst: number; mBuy: number };

function sum(
  rows: { r: LineResult; purchase: number | null }[],
): Omit<SetTotals, 'share'> & { acc: Acc } {
  const acc: Acc = { est: 0, lg: 0, ic: 0, fin: 0, mEst: 0, mBuy: 0 };
  let included = 0;
  let noSales = 0;
  let excluded = 0;
  let hidden = 0;
  for (const { r, purchase } of rows) {
    if (r.hidden) {
      hidden++;
      continue;
    }
    if (r.hasError) {
      excluded++;
      continue;
    }
    if (!r.monthlyQty) {
      noSales++;
      continue;
    }
    included++;
    const q = r.monthlyQty;
    acc.est += r.price! * q;
    acc.lg += r.logistics.amount! * q;
    acc.ic += r.incentive.amount! * q;
    acc.fin += r.final! * q;
    if (purchase) {
      acc.mEst += r.price! * q;
      acc.mBuy += purchase * q;
    }
  }
  return {
    estimate: Math.round(acc.est),
    logistics: Math.round(acc.lg),
    incentive: Math.round(acc.ic),
    final: Math.round(acc.fin),
    marginRate: acc.mEst ? round1(((acc.mEst - acc.mBuy) / acc.mEst) * 100) : null,
    included,
    noSales,
    excluded,
    hidden,
    acc,
  };
}

export function calcQuote(draft: QuoteDraft, sales: SalesData | undefined): QuoteCalc {
  const lines: Record<string, LineResult> = {};
  const extras: Record<string, LineResult> = {};
  const qRows = draft.lines.map((l) => {
    const r = calcLine(l, draft, monthlyQtyOf(sales, l.productId));
    lines[r.key] = r;
    return { r, purchase: l.purchase };
  });
  const xRows = draft.extras.map((x) => {
    const r = calcExtra(x, draft);
    extras[r.key] = r;
    return { r, purchase: x.purchase };
  });
  const q = sum(qRows);
  const x = sum(xRows);
  const allAcc: Acc = {
    est: q.acc.est + x.acc.est,
    lg: q.acc.lg + x.acc.lg,
    ic: q.acc.ic + x.acc.ic,
    fin: q.acc.fin + x.acc.fin,
    mEst: q.acc.mEst + x.acc.mEst,
    mBuy: q.acc.mBuy + x.acc.mBuy,
  };
  const share = (v: number) => (allAcc.est ? round1((v / allAcc.est) * 100) : 0);
  const strip = ({ acc, ...rest }: typeof q): Omit<SetTotals, 'share'> => (void acc, rest);
  const all: SetTotals = {
    estimate: Math.round(allAcc.est),
    logistics: Math.round(allAcc.lg),
    incentive: Math.round(allAcc.ic),
    final: Math.round(allAcc.fin),
    marginRate: allAcc.mEst ? round1(((allAcc.mEst - allAcc.mBuy) / allAcc.mEst) * 100) : null,
    included: q.included + x.included,
    noSales: q.noSales + x.noSales,
    excluded: q.excluded + x.excluded,
    hidden: q.hidden + x.hidden,
    share: allAcc.est ? 100 : 0,
  };
  const issues = [...Object.values(lines), ...Object.values(extras)].flatMap((r) => r.issues);
  return {
    lines,
    extras,
    totals: {
      quote: { ...strip(q), share: share(q.acc.est) },
      extra: { ...strip(x), share: share(x.acc.est) },
      all,
    },
    errorCount: issues.filter((i) => i.level === 'error').length,
    warnCount: issues.filter((i) => i.level === 'warn').length,
  };
}

/** 가격 방법 예시 문장 — 편집 패널 입력칸 아래 */
export function modeExample(raw: QuoteLine, def: PriceDefault = DEFAULT_PRICE): string {
  const line = resolveLine(raw, def);
  const p = linePrice(line);
  switch (line.mode) {
    case 'inherit':
      return '';
    case 'fixed_price':
      return line.value != null ? `견적가 ${n(line.value)}원` : '견적가를 원 단위로 넣어야 합니다';
    case 'fixed_discount':
      if (line.value == null || p == null) return '할인 %를 넣어야 합니다';
      return line.value >= 0
        ? `기본가 ${n(line.listPrice)}원에서 ${line.value}% 할인 → ${n(p)}원`
        : `기본가 ${n(line.listPrice)}원보다 ${-line.value}% 비싸게 → ${n(p)}원`;
    case 'fixed_margin':
      if (!line.purchase) return '매입가가 없어서 쓸 수 없습니다';
      if (line.value == null || p == null) return '마진 %를 넣어야 합니다';
      return `매입가 ${n(line.purchase)}원에 마진 ${line.value}% → ${n(p)}원`;
    case 'no_discount':
      return `기본가 ${n(line.listPrice)}원 그대로`;
    case 'hidden':
      return '이 상품은 합계에서 빠집니다';
  }
}
