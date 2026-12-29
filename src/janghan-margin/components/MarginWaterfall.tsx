// 12월 순매출에서 장한 순마진까지 — 빠지는 돈을 차례로
import { ChartCard, WaterfallChart, type WaterfallStep } from '@foodcook/ui';
import { won } from '@/settlement-guide/libs/pb-calc';
import { DEDUCTION_KEYS, DEDUCTION_SHORT } from '../config/labels';
import type { Totals } from '../libs/margin-calc';

/** 원 단위 그대로 보여 준다 */
const man = (v: number) => Math.round(v);

export default function MarginWaterfall({ t, height = 280 }: { t: Totals; height?: number }) {
  const steps: WaterfallStep[] = [
    { label: '순매출', value: man(t.net), kind: 'start' },
    ...DEDUCTION_KEYS.filter((k) => t.deductions[k] !== 0).map((k) => ({
      label: DEDUCTION_SHORT[k],
      value: -man(t.deductions[k]),
      kind: 'delta' as const,
    })),
    { label: '매입', value: -man(t.cost), kind: 'delta' },
    { label: '순마진', value: man(t.margin), kind: 'total' },
  ];
  return (
    <ChartCard
      title="12월 순매출이 장한 순마진이 되기까지"
      subtitle="원 · 매입가 있는 장한유통 상품만"
      height={height}
      table={{
        columns: ['항목', '금액(원)'],
        rows: steps.map((s) => [s.label, won(s.value)]),
      }}
    >
      {/* cook-ui 워터폴은 세로축 글자 자리가 56px 로 고정이라 원 단위(600,000,000)가 잘린다 —
          왼쪽 여백을 더 주고 svg 밖으로 글자가 나가도 보이게 한다(styles.css 의 jm-waterfall) */}
      <div className="jm-waterfall pl-12">
        <WaterfallChart steps={steps} height={height} unit="원" ariaLabel="순매출에서 순마진까지" />
      </div>
    </ChartCard>
  );
}
