// 정성유통 브랜드 정산 단계별 풀이 — 판매금액 → 매입원가 → 장한 마진 → 본사 지급액 → 정성유통 장려금 → 장한에 남는 돈
// 본사 지급액이 없는 브랜드(marginRate null)는 판매금액 → 정성유통 장려금만 보여 준다
import { Num } from '@foodcook/ui';
import { JANGSUNG_INCENTIVE_RATE } from '../config/jangsung-pb';
import { calcJangsungIncentive, calcPb, withoutVat, won } from '../libs/pb-calc';

function Step({ label, formula, value }: { label: string; formula: string; value: number }) {
  return (
    <li className="border-line-subtle flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b py-2">
      <span className="flex flex-col">
        <span className="t-body-14 text-fg-strong font-semibold">{label}</span>
        <span className="t-caption-12 text-fg-muted">{formula}</span>
      </span>
      <span className="t-body-14">
        <Num value={value} unit="원" />
      </span>
    </li>
  );
}

function Total({ label, formula, value }: { label: string; formula?: string; value: number }) {
  return (
    <li className="bg-brand-tint my-2 flex items-center justify-between gap-4 rounded-sm px-3 py-2">
      <span className="flex flex-col">
        <span className="t-heading-15 text-fg-strong">{label}</span>
        {formula && <span className="t-caption-12 text-fg-muted">{formula}</span>}
      </span>
      <span className="t-heading-18 text-fg-brand-strong">
        <Num value={value} unit="원" strong />
      </span>
    </li>
  );
}

export default function PbExample({
  input,
  marginRate,
  taxable,
}: {
  input: { qty: number; unitPrice: number; unitCost: number };
  /** PB 장한 마진 % — 본사 지급액이 없는 브랜드는 null */
  marginRate: number | null;
  /** 과세 상품인지 — 장려금은 부가세를 뺀 금액으로 계산한다 */
  taxable: boolean;
}) {
  const { sales, cost, margin, payout } = calcPb({ ...input, marginRate: marginRate ?? 0 });
  const incentive = calcJangsungIncentive(sales, taxable, JANGSUNG_INCENTIVE_RATE);
  const incentiveFormula = `${
    taxable
      ? `판매금액 ${won(sales)} ÷ 1.1 = ${won(Math.round(withoutVat(sales, true)))}(부가세 제외)`
      : `판매금액 ${won(sales)}(면세)`
  } × ${JANGSUNG_INCENTIVE_RATE}% · 장한유통이 냅니다`;

  return (
    <ol className="flex flex-col">
      <Step
        label="① 총 판매금액"
        formula={`판매단가 ${won(input.unitPrice)} × ${won(input.qty)}개`}
        value={sales}
      />
      {marginRate != null ? (
        <>
          <Step
            label="② 매입원가"
            formula={`매입단가 ${won(input.unitCost)} × ${won(input.qty)}개`}
            value={-cost}
          />
          <Step
            label="③ 장한유통 마진"
            formula={`판매금액 ${won(sales)} × ${marginRate}% (원 단위 반올림)`}
            value={-margin}
          />
          <Total label="본사 지급액 (① − ② − ③)" value={payout} />
          <Step label="④ 정성유통 장려금" formula={incentiveFormula} value={-incentive} />
          <Total
            label="장한에 남는 돈 (③ − ④)"
            formula="판매금액에서 매입원가 · 본사 지급액 · 정성유통 장려금을 뺀 금액입니다. 앱 사용료 · 간선비는 빼지 않았습니다."
            value={margin - incentive}
          />
        </>
      ) : (
        <>
          <Step label="② 정성유통 장려금" formula={incentiveFormula} value={-incentive} />
          <Total
            label="장려금을 뺀 금액 (① − ②)"
            formula="매입원가 · 앱 사용료 · 간선비는 빼지 않았습니다. 본사 지급액은 없습니다."
            value={sales - incentive}
          />
        </>
      )}
    </ol>
  );
}
