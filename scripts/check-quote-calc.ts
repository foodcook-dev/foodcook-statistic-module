// 견적서 계산 확인 — src/mock/expected_totals.json 과 비교한다
// 실행: npx tsx --tsconfig tsconfig.app.json scripts/check-quote-calc.ts
import expected from '../src/mock/expected_totals.json';
import { __initialDraft, getSales } from '../src/quote-builder/api/mock-api';
import { calcQuote } from '../src/quote-builder/libs/calc';
import type { QuoteDraft } from '../src/quote-builder/types';

let fail = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fail++;
  console.log(
    `${ok ? '✔' : '✘'} ${name}: ${JSON.stringify(got)}${ok ? '' : ` (기대 ${JSON.stringify(want)})`}`,
  );
};

const main = async () => {
  const sales = await getSales();
  // 정산가 지정 상품 [예시] 줄(안주일체 상품)은 원본 목업에 없어 기대값 비교에서 뺀다
  const full = __initialDraft();
  const draft = { ...full, lines: full.lines.filter((l) => !l.costOverride) };
  const c = calcQuote(draft, sales);

  for (const set of ['quote', 'extra', 'all'] as const) {
    const t = c.totals[set];
    const w = expected.totals[set] as Record<string, number>;
    eq(
      `${set} 합계`,
      [
        t.estimate,
        t.logistics,
        t.incentive,
        t.final,
        t.marginRate,
        t.included,
        t.noSales,
        t.excluded,
        t.share,
      ],
      [
        w.estimate,
        w.logistics,
        w.incentive,
        w.final,
        w.margin_rate,
        w.included,
        w.no_sales,
        w.excluded,
        w.share,
      ],
    );
  }
  eq('숨김', c.totals.quote.hidden, expected.totals.quote.hidden);

  const got = Object.entries(c.lines).flatMap(([id, r]) =>
    r.issues.map((i) => `${id}|${i.level}|${i.code}`),
  );
  const want = expected.warnings.map((w) => `${w.line_id}|${w.level}|${w.text}`);
  eq('경고', got.sort(), want.sort());

  for (const l of expected.lines_with_sales) {
    const r = c.lines[String(l.line_id)];
    eq(
      `줄 ${l.name.slice(0, 12)}`,
      [r.price, r.logistics.amount, r.incentive.amount, r.final, r.monthlyQty, r.lineTotal],
      [l.estimate_price, l.logistics_fee, l.incentive, l.final_price, l.monthly_qty, l.line_total],
    );
  }
  for (const l of expected.extra_lines) {
    const r = c.extras[`x${l.product_id}`];
    eq(
      `부가 ${l.product_id}`,
      [r.price, r.logistics.amount, r.final, r.lineTotal],
      [l.estimate_price, l.logistics_fee, l.final_price, l.line_total],
    );
  }

  const one: QuoteDraft = { ...draft, settings: { ...draft.settings, rounding: 'one' } };
  const c1 = calcQuote(one, sales);
  eq(
    '1원 단위',
    [
      c1.lines['24239'].logistics.amount,
      c1.lines['24088'].logistics.amount,
      c1.lines['24078'].logistics.amount,
      c1.lines['24078'].incentive.amount,
    ],
    [188, 383, 522, 348],
  );

  const none: QuoteDraft = {
    ...draft,
    feeDefaults: {
      logistics: { mode: 'none', value: null },
      incentive: { mode: 'none', value: null },
    },
    lines: draft.lines.map((l) => ({
      ...l,
      logistics: { mode: 'inherit', value: null },
      incentive: { mode: 'inherit', value: null },
    })),
  };
  const cn = calcQuote(none, sales);
  eq('수수료 없음', [cn.totals.quote.final, cn.totals.quote.marginRate], [824005, 6.5]);

  console.log(fail ? `\n실패 ${fail}건` : '\n모두 맞음');
  process.exit(fail ? 1 : 0);
};
main();
