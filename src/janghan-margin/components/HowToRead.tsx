// 계산 방법 — 상자와 화살표로 보여 주는 예시(가상 숫자). 실제 데이터와 헷갈리지 않게 점선 · "예시" 표시
import { ChevronDown, Info } from 'lucide-react';
import { Chip } from '@foodcook/ui';
import { won } from '@/settlement-guide/libs/pb-calc';
import { simpleUnit } from '../libs/margin-calc';

const EX = {
  price: 10000,
  cost: 8000,
  parts: [
    { label: '물류수수료', rate: 2 },
    { label: '본사 지급액', rate: 1 },
    { label: '정성유통 장려금', rate: 2 },
  ],
  q30: 120,
};

type Box = { label: string; value?: number; note?: string; strong?: boolean };

function Flow({ items, showValue }: { items: (Box | string)[]; showValue: boolean }) {
  return (
    <div className="flex flex-wrap items-stretch gap-2">
      {items.map((it, i) =>
        typeof it === 'string' ? (
          <span key={i} className="t-heading-18 text-fg-muted flex items-center px-0.5" aria-hidden>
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
            {showValue && it.value != null && (
              <span
                className={`t-body-14 tabular-nums ${it.strong ? 'text-fg-brand-strong font-semibold' : 'text-fg-strong'}`}
              >
                {won(it.value)}원
              </span>
            )}
            {showValue && it.note && <span className="t-caption-12 text-fg-muted">{it.note}</span>}
          </div>
        ),
      )}
    </div>
  );
}

export default function HowToRead() {
  const r = simpleUnit(
    EX.price,
    EX.cost,
    EX.parts.map((p) => p.rate),
  );
  const minus = r.parts.reduce((a, b) => a + b, 0);
  const items: (Box | string)[] = [
    { label: '판매가', value: EX.price, note: '견적서 가격' },
    '−',
    {
      label: '빠지는 돈',
      value: minus,
      note: EX.parts.map((p) => `${p.label} ${p.rate}%`).join(' · '),
    },
    '=',
    { label: '장한 몫', value: r.share },
    '−',
    { label: '매입가', value: EX.cost, note: '사 온 가격' },
    '=',
    { label: '1개당 마진', value: r.margin, strong: true },
  ];

  return (
    <details className="group border-line-subtle bg-surface rounded-md border">
      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 px-4 py-3 select-none">
        <span className="t-body-14 text-fg-body inline-flex items-center gap-1.5 font-semibold">
          <Info size={14} aria-hidden />
          계산 방법
        </span>
        <Flow items={items} showValue={false} />
        <span className="t-body-13 text-fg-muted ml-auto inline-flex items-center gap-1">
          예시로 보기
          <ChevronDown
            size={14}
            className="transition-transform group-open:rotate-180"
            aria-hidden
          />
        </span>
      </summary>
      <div className="border-line-subtle border-t px-4 py-4">
        <div className="border-line-strong flex flex-col gap-3 rounded-md border border-dashed p-4">
          <div className="flex items-center gap-2">
            <Chip tone="neutral" variant="outline">
              예시 · 가상 숫자
            </Chip>
            <span className="t-caption-12 text-fg-muted">
              실제 데이터가 아닙니다. 계산 순서만 보여 드립니다.
            </span>
          </div>
          <Flow items={items} showValue />
          <div className="t-body-13 text-fg-body flex flex-wrap items-center gap-2">
            <span>12월에 {EX.q30}개 팔리면</span>
            <span className="tabular-nums">
              {won(r.margin)}원 × {EX.q30}개 =
            </span>
            <span className="text-fg-brand-strong font-semibold tabular-nums">
              {won(r.margin * EX.q30)}원 남음
            </span>
          </div>
          <p className="t-caption-12 text-fg-muted">
            빠지는 돈은 장한이 내는 돈만 셉니다(앱 사용료 · 물류수수료 · 본사 지급액 · 정성유통
            장려금 · 간선비). 프랜차이즈 매출장려금은 식자재쿡이 내는 돈이라 빼지 않습니다. 품목별
            표에서 상품을 누르면 그 상품의 실제 계산을 볼 수 있습니다.
          </p>
        </div>
      </div>
    </details>
  );
}
