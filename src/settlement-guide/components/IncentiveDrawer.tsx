// 매출장려금 상세 — 기본요율 · 품목 표 · 특이사항
import { Chip, Drawer, KV, Num, Section } from '@foodcook/ui';
import { BASIS, PAY_RULE_TONE } from '../config/labels';
import type { FranchiseIncentive } from '../types';

export default function IncentiveDrawer({
  item,
  onClose,
  onPrev,
  onNext,
}: {
  item?: FranchiseIncentive;
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
}) {
  return (
    <Drawer
      open={!!item}
      onOpenChange={(o) => !o && onClose()}
      title={item?.names.join(' · ') ?? ''}
      subtitle="프랜차이즈 매출장려금"
      chips={item?.exception ? <Chip tone="warning">예외 — 따로 관리</Chip> : undefined}
      onPrev={onPrev}
      onNext={onNext}
    >
      {item && (
        <div className="flex flex-col gap-6">
          <KV
            labelWidth={180}
            rows={item.baseRates.map((r) => ({
              label: <Chip tone={PAY_RULE_TONE.base}>{r.label ?? '기본요율'}</Chip>,
              value: <Num value={r.rate} unit="%" digits={r.rate % 1 ? 1 : 0} strong />,
            }))}
          />

          <Section title="따로 정한 품목">
            {item.items.length ? (
              <div className="border-line-subtle overflow-x-auto rounded-md border">
                <table className="t-body-13 w-full">
                  <thead className="bg-subtle text-fg-muted">
                    <tr>
                      <th className="px-3 py-2 text-left font-semibold">품명</th>
                      <th className="px-3 py-2 text-left font-semibold whitespace-nowrap">
                        상품번호
                      </th>
                      <th className="px-3 py-2 text-left font-semibold whitespace-nowrap">
                        지급 기준
                      </th>
                      <th className="px-3 py-2 text-right font-semibold whitespace-nowrap">
                        금액 · 요율
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {item.items.map((i) => (
                      <tr key={i.name} className="border-line-subtle text-fg-body border-t">
                        <td className="px-3 py-2">{i.name}</td>
                        <td className="t-mono-12 px-3 py-2 whitespace-nowrap">
                          {i.productNo ?? '–'}
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap">
                          <Chip tone={BASIS[i.basis].tone} title={BASIS[i.basis].help}>
                            {BASIS[i.basis].label}
                          </Chip>
                        </td>
                        <td className="px-3 py-2 text-right whitespace-nowrap">
                          {i.basis === 'per_unit' && <Num value={i.amount} unit="원" />}
                          {i.basis === 'rate' && <Num value={i.rate} unit="%" />}
                          {i.basis === 'excluded' && <Num value={0} unit="원" />}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="t-body-14 text-fg-muted">
                따로 정리된 품목이 없습니다. 매출제외 상품을 뺀 매출에 기본요율을 곱합니다.
              </p>
            )}
          </Section>

          {!!item.notes.length && (
            <Section title="특이사항">
              <ul className="t-body-14 text-fg-body flex list-disc flex-col gap-1 pl-5">
                {item.notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </Section>
          )}
        </div>
      )}
    </Drawer>
  );
}
