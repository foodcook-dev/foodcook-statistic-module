// 수수료 계산 규칙(회사 정책 — 미결 가정 D2 · D5)
// 모두: 지금 규칙을 한 문장 + 실제 상품 계산 예시로 본다.
// 관리자: 4가지 조합을 눌러 보면 화면 전체가 그 규칙으로 다시 계산된다(미리보기 · 저장되지 않음).
import { useMemo } from 'react';
import { Card, CardHeader, Chip, Num } from '@foodcook/ui';
import { calcQuote } from '../libs/calc';
import type { CalcSettings, QuoteCalc, QuoteDraft, SalesData } from '../types';

const BASIS = { estimate: '견적가(파는 값)', purchase: '매입가(사 오는 값)' } as const;
const ROUND = { ten: '10원 단위로 올림', one: '1원 단위로 반올림' } as const;
const COMBOS: CalcSettings[] = [
  { basis: 'estimate', rounding: 'ten' },
  { basis: 'estimate', rounding: 'one' },
  { basis: 'purchase', rounding: 'ten' },
  { basis: 'purchase', rounding: 'one' },
];
const same = (a?: CalcSettings, b?: CalcSettings) =>
  !!a && !!b && a.basis === b.basis && a.rounding === b.rounding;

export default function CalcRuleCard({
  draft,
  calc,
  sales,
  policy,
  isApprover,
  onPreview,
}: {
  draft: QuoteDraft;
  calc: QuoteCalc;
  sales?: SalesData;
  /** 지금 적용 중인 규칙(회사 정책) */
  policy?: CalcSettings;
  isApprover: boolean;
  onPreview: (s: CalcSettings) => void;
}) {
  const cur = draft.settings;
  // 예시로 쓸 상품 — 물류수수료를 %로 붙이는 첫 상품
  const sample = draft.lines.find(
    (l) => l.mode !== 'hidden' && calc.lines[l.id]?.logistics.effective.mode === 'rate',
  );
  const sampleOf = (c: QuoteCalc) => (sample ? c.lines[sample.id]?.logistics : undefined);

  const options = useMemo(
    () =>
      isApprover
        ? COMBOS.map((s) => {
            const c = calcQuote({ ...draft, settings: s }, sales);
            return { s, bill: c.totals.quote.final, fee: sampleOf(c)?.amount ?? null };
          })
        : [],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isApprover, draft, sales],
  );
  const policyBill = options.find((o) => same(o.s, policy ?? cur))?.bill ?? null;

  return (
    <Card>
      <CardHeader
        title="수수료 계산 규칙"
        subtitle="물류수수료 · 장려금을 %로 붙일 때 쓰는 회사 규칙입니다. 정책이 바뀌면 관리자가 바꿉니다."
        action={<Chip tone="neutral">회사 정책</Chip>}
      />
      <div className="flex flex-col gap-3">
        <p className="t-body-14 text-fg-strong">
          % 는 <b className="text-fg-brand-strong">{BASIS[cur.basis]}</b>에 곱하고,{' '}
          <b className="text-fg-brand-strong">{ROUND[cur.rounding]}</b>합니다.
          {!same(cur, policy) && policy && (
            <Chip tone="warning" className="ml-2">
              미리보기 중
            </Chip>
          )}
        </p>
        {sample && (
          <p className="t-body-13 text-fg-muted">
            예) {sample.name} — {calc.lines[sample.id]?.logistics.formula}원
          </p>
        )}

        {isApprover && (
          <div className="border-line-subtle flex flex-col gap-2 border-t pt-3">
            <span className="t-body-13 text-fg-strong font-semibold">
              규칙을 바꾸면 어떻게 달라지나요?{' '}
              <span className="text-fg-muted font-normal">
                (관리자만 보입니다 · 눌러서 미리보기, 저장되지 않습니다)
              </span>
            </span>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {options.map((o) => {
                const on = same(o.s, cur);
                const isPolicy = same(o.s, policy);
                const delta = o.bill != null && policyBill != null ? o.bill - policyBill : null;
                return (
                  <button
                    key={`${o.s.basis}-${o.s.rounding}`}
                    type="button"
                    aria-pressed={on}
                    onClick={() => onPreview(o.s)}
                    className={`flex flex-col items-start gap-1 rounded-md border p-3 text-left ${
                      on
                        ? 'border-line-brand bg-brand-tint'
                        : 'border-line-subtle bg-surface hover:bg-row-hover'
                    }`}
                  >
                    <span className="t-body-13 text-fg-strong flex items-center gap-1 font-semibold">
                      {o.s.basis === 'estimate' ? '견적가' : '매입가'} × % ·{' '}
                      {o.s.rounding === 'ten' ? '10원 올림' : '1원 단위'}
                      {isPolicy && <Chip tone="success">지금 규칙</Chip>}
                    </span>
                    <span className="t-caption-12 text-fg-muted">한 달 예상 청구액</span>
                    <span className="t-body-14 text-fg-strong">
                      <Num value={o.bill} unit="원" strong />
                      {delta != null && delta !== 0 && (
                        <span className="t-caption-12 text-fg-muted ml-1">
                          (<Num value={delta} signed />
                          원)
                        </span>
                      )}
                    </span>
                    {sample && (
                      <span className="t-caption-12 text-fg-muted">
                        예시 상품 물류수수료 <Num value={o.fee} unit="원" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
