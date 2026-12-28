// 싱싱 월말 마감 — 10월 말 예시 두 줄 + 금액 확인 순서
import { ArrowRight } from 'lucide-react';
import { Chip, Section } from '@foodcook/ui';

const CASES = [
  {
    order: '10/30(금) 13:59 주문',
    ship: '10/31(토) 배송',
    month: '10월 정산',
    tone: 'success' as const,
  },
  {
    order: '10/30(금) 14:00 이후 주문',
    ship: '11/3(화) 배송 — 일 · 월은 배송 없음',
    month: '11월 정산',
    tone: 'warning' as const,
  },
];

const STEPS = [
  '싱싱의 월 마지막 날 주문 목록을 뽑습니다(직전 정산 시트의 마지막 날부터 함께 뽑습니다).',
  '마지막 날 14:00 이후 주문이 있는지 확인합니다.',
  '14:00 이후 주문을 뺍니다(월말이 주말이면 직전 금요일 14:00 이후 주문).',
  '뺀 나머지 합계가 싱싱이 보내 준 금액과 같은지 확인합니다.',
];

export default function SingsingCutoff() {
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <Section title="월말 마감 예시 (10월 → 11월)">
        <ul className="flex flex-col gap-2">
          {CASES.map((c) => (
            <li
              key={c.order}
              className="border-line-subtle flex flex-wrap items-center gap-2 rounded-sm border px-3 py-2"
            >
              <span className="t-body-14 text-fg-strong font-semibold">{c.order}</span>
              <ArrowRight size={14} className="text-fg-subtle" aria-hidden />
              <span className="t-body-13 text-fg-body">{c.ship}</span>
              <Chip tone={c.tone} className="ml-auto">
                {c.month}
              </Chip>
            </li>
          ))}
        </ul>
      </Section>
      <Section title="금액 확인 순서">
        <ol className="flex flex-col gap-2">
          {STEPS.map((s, i) => (
            <li key={s} className="flex gap-2">
              <span className="bg-brand-tint t-caption-12 text-fg-brand-strong flex size-5 shrink-0 items-center justify-center rounded-full font-semibold">
                {i + 1}
              </span>
              <span className="t-body-14 text-fg-body">{s}</span>
            </li>
          ))}
        </ol>
      </Section>
    </div>
  );
}
