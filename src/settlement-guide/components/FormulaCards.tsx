// 정성유통 브랜드 정산 공식 — PB · NB 를 쉬운 말 한 줄 + 숫자 예시 상자로 보여 준다
import { Card, CardHeader, Chip } from '@foodcook/ui';
import { pct, won } from '../libs/pb-calc';

// 예시 숫자(가상) — 오사카멘치 기준 요율
const EX = { brand: '오사카멘치', qty: 10, price: 10000, unitCost: 6000, pbMargin: 10, nbRate: 3 };

/** value 가 글자면 그대로(요율 등), 숫자면 원 단위로 */
type Box = { label: string; value: number | string; note?: string; strong?: boolean };

function Steps({ items }: { items: (Box | string)[] }) {
  return (
    <div className="flex flex-wrap items-stretch gap-2">
      {items.map((it, i) =>
        typeof it === 'string' ? (
          <span key={i} className="t-heading-18 text-fg-muted flex items-center" aria-hidden>
            {it}
          </span>
        ) : (
          <div
            key={it.label}
            className={`flex min-w-24 flex-col justify-center rounded-md border px-3 py-2 ${
              it.strong ? 'border-line-brand bg-brand-tint' : 'border-line-subtle bg-surface'
            }`}
          >
            <span
              className={`t-body-13 ${it.strong ? 'text-fg-brand-strong font-semibold' : 'text-fg-muted'}`}
            >
              {it.label}
            </span>
            <span
              className={`t-body-14 tabular-nums ${it.strong ? 'text-fg-brand-strong font-semibold' : 'text-fg-strong'}`}
            >
              {typeof it.value === 'number' ? `${won(it.value)}원` : it.value}
            </span>
            {it.note && <span className="t-caption-12 text-fg-muted">{it.note}</span>}
          </div>
        ),
      )}
    </div>
  );
}

function Formula({
  tag,
  plain,
  formula,
  items,
  after,
}: {
  tag: string;
  plain: string;
  formula: string;
  items: (Box | string)[];
  after: string;
}) {
  return (
    <div className="bg-subtle flex flex-col gap-3 rounded-md p-4">
      <span className="t-caption-12 text-fg-muted">{tag}</span>
      <span className="t-heading-16 text-fg-strong">{plain}</span>
      <span className="t-body-13 text-fg-muted">공식: {formula}</span>
      <div className="border-line-strong flex flex-col gap-2 rounded-md border border-dashed p-3">
        <span className="t-caption-12 text-fg-muted">
          예시 — {EX.brand} 상품 1개 {won(EX.price)}원을 {EX.qty}개 팔았을 때
        </span>
        <Steps items={items} />
        <span className="t-body-13 text-fg-body">{after}</span>
      </div>
    </div>
  );
}

export default function FormulaCards() {
  const sales = EX.price * EX.qty;
  const cost = EX.unitCost * EX.qty;
  const margin = pct(sales, EX.pbMargin);
  const pbHq = sales - cost - margin;
  const nbHq = pct(sales, EX.nbRate);

  return (
    <Card>
      <CardHeader
        title="정산 공식"
        subtitle="본사에 얼마를 주는지가 PB · NB 에 따라 다릅니다. 숫자는 이해를 돕는 예시입니다."
        action={
          <Chip tone="neutral" variant="outline">
            예시 · 가상 숫자
          </Chip>
        }
      />
      <div className="grid gap-3 xl:grid-cols-2">
        <Formula
          tag="PB(전용) 상품"
          plain="물건값과 장한 마진만 빼고, 남은 돈은 전부 본사에 줍니다."
          formula="본사 지급액 = 판매금액 − 매입원가 − 장한 마진(판매금액 × 브랜드별 마진율)"
          items={[
            { label: '판매금액', value: sales, note: `${won(EX.price)}원 × ${EX.qty}개` },
            '−',
            { label: '매입원가', value: cost, note: `${won(EX.unitCost)}원 × ${EX.qty}개` },
            '−',
            { label: '장한 마진', value: margin, note: `판매금액 × ${EX.pbMargin}%` },
            '=',
            { label: '본사 지급액', value: pbHq, strong: true },
          ]}
          after={`장한유통은 장한 마진 ${won(margin)}원만 남기고, 나머지 ${won(pbHq)}원을 본사에 줍니다.`}
        />
        <Formula
          tag="NB(범용) 상품"
          plain="판매금액의 정해진 %만 본사에 줍니다. 나머지는 장한유통 몫입니다."
          formula="본사 지급액 = 판매금액 × 브랜드별 %"
          items={[
            { label: '판매금액', value: sales, note: `${won(EX.price)}원 × ${EX.qty}개` },
            '×',
            { label: 'NB 요율', value: `${EX.nbRate}%`, note: `${EX.brand} 기준` },
            '=',
            { label: '본사 지급액', value: nbHq, strong: true },
          ]}
          after={`본사는 ${won(nbHq)}원을 받고, ${won(sales - nbHq)}원은 장한유통 몫입니다(여기서 매입원가를 냅니다). NB 지급이 없는 브랜드도 있습니다.`}
        />
      </div>
    </Card>
  );
}
