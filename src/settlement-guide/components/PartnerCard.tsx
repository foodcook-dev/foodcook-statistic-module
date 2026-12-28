// 파트너사 한 곳 — 한 줄 요약 → 수수료율 → 정산 공식 → 꼭 알아둘 점 (+ 파트너사별 덧붙임)
import type { ReactNode } from 'react';
import { Card, CardHeader, Chip, Num, Section } from '@foodcook/ui';
import { calcAppFee, won } from '../libs/pb-calc';
import type { Partner } from '../types';

/** 수수료 예시에 쓰는 매출 */
const SAMPLE_SALES = 1_000_000;

export default function PartnerCard({
  partner,
  highlight,
  children,
}: {
  partner: Partner;
  highlight?: boolean;
  /** 파트너사별 덧붙임(싱싱 마감 그림 · 장한 예시 표) */
  children?: ReactNode;
}) {
  return (
    <div
      id={`partner-${partner.id}`}
      className={highlight ? 'ring-line-brand rounded-md ring-2' : ''}
    >
      <Card>
        <CardHeader
          title={partner.name}
          subtitle={partner.summary}
          action={
            partner.brands && (
              <span className="flex flex-wrap justify-end gap-1">
                {partner.brands.map((b) => (
                  <Chip key={b} tone="neutral" variant="outline">
                    {b}
                  </Chip>
                ))}
              </span>
            )
          }
        />
        <div className="flex flex-col gap-5">
          <div className="grid gap-3 md:grid-cols-2">
            <Section title="앱 수수료">
              <ul className="flex flex-col gap-1">
                {partner.fees.map((f) => {
                  const { fee } = calcAppFee(SAMPLE_SALES, f.rate);
                  return (
                    <li
                      key={f.label}
                      className="bg-subtle flex items-center justify-between gap-2 rounded-sm px-3 py-2"
                    >
                      <span className="t-body-14 text-fg-body">{f.label}</span>
                      <span className="flex flex-col items-end">
                        <span className="t-heading-15 text-fg-strong">
                          <Num value={f.rate} digits={f.rate % 1 ? 2 : 0} unit="%" strong />
                        </span>
                        <span className="t-caption-12 text-fg-muted">
                          매출 {won(SAMPLE_SALES)}원이면 {won(fee)}원
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </Section>
            <Section title="정산 공식">
              <p className="bg-subtle t-body-14 text-fg-strong rounded-sm px-3 py-2 font-semibold">
                {partner.formula}
              </p>
            </Section>
          </div>
          <Section title="꼭 알아둘 점">
            <ul className="t-body-14 text-fg-body flex list-disc flex-col gap-1 pl-5">
              {partner.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </Section>
          {children}
        </div>
      </Card>
    </div>
  );
}
