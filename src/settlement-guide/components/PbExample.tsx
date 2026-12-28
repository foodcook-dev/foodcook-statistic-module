// PB 정산 단계별 풀이 — 판매금액 → 매입원가 → 장한 마진 → 본사 지급액
import { Num } from '@foodcook/ui';
import { won, type PbResult } from '../libs/pb-calc';
import type { PbExample as Example } from '../types';

export default function PbExample({
  example,
  marginRate,
  result,
}: {
  example: Example;
  marginRate: number;
  result: PbResult;
}) {
  const steps = [
    {
      label: '① 총 판매금액',
      formula: `판매단가 ${won(example.unitPrice)} × ${won(example.qty)}개`,
      value: result.sales,
    },
    {
      label: '② 매입원가',
      formula: `매입단가 ${won(example.unitCost)} × ${won(example.qty)}개`,
      value: -result.cost,
    },
    {
      label: '③ 장한유통 마진',
      formula: `판매금액 ${won(result.sales)} × ${marginRate}% (원 단위 반올림)`,
      value: -result.margin,
    },
  ];

  return (
    <ol className="flex flex-col">
      {steps.map((s) => (
        <li
          key={s.label}
          className="border-line-subtle flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b py-2"
        >
          <span className="flex flex-col">
            <span className="t-body-14 text-fg-strong font-semibold">{s.label}</span>
            <span className="t-caption-12 text-fg-muted">{s.formula}</span>
          </span>
          <span className="t-body-14">
            <Num value={s.value} unit="원" />
          </span>
        </li>
      ))}
      <li className="bg-brand-tint mt-2 flex items-center justify-between gap-4 rounded-sm px-3 py-2">
        <span className="t-heading-15 text-fg-strong">본사 지급액 (① − ② − ③)</span>
        <span className="t-heading-18 text-fg-brand-strong">
          <Num value={result.payout} unit="원" strong />
        </span>
      </li>
    </ol>
  );
}
