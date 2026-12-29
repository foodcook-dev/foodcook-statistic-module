// 장한유통 덧붙임 — 앱 사용료 계산 순서 · 물류수수료 흐름 · 상품별 기준 · 수국칼 예시 표 · 특이 상품
import { ArrowRight } from 'lucide-react';
import { Chip, Num, Section } from '@foodcook/ui';
import {
  JANGHAN_FEE_EXAMPLE,
  JANGHAN_SPECIALS,
  LOGISTICS_RULES,
  SUGUKKAL_EXAMPLE,
} from '../config/partners';
import { pct, won } from '../libs/pb-calc';

const FLOW = ['장한유통', '쿡 (다른 매출장려금과 합침)', '프랜차이즈 본사'];

/** 앱 사용료 계산 순서 — 영수증처럼 위에서 아래로 */
function FeeSteps() {
  const ex = JANGHAN_FEE_EXAMPLE;
  const final = ex.order - ex.uniform - ex.cancel;
  const fee = pct(final, ex.rate);
  const rows = [
    { sign: '', label: '주문액', note: '한 달 동안 들어온 주문', value: ex.order },
    { sign: '−', label: '수국칼 유니폼', note: '수국칼에 돌려줄 돈이라 뺍니다', value: ex.uniform },
    { sign: '−', label: '부분취소액', note: '취소 · 부분환불된 금액', value: ex.cancel },
  ];
  return (
    <Section title="앱 사용료는 이렇게 계산합니다">
      <div className="grid gap-4 md:grid-cols-2">
        <ol className="border-line-subtle flex flex-col rounded-md border px-4 py-2">
          {rows.map((r) => (
            <li
              key={r.label}
              className="border-line-subtle flex items-center justify-between gap-3 border-b py-2"
            >
              <span className="flex flex-col">
                <span className="t-body-14 text-fg-strong font-semibold">
                  <span className="text-fg-muted mr-1 inline-block w-3">{r.sign}</span>
                  {r.label}
                </span>
                <span className="t-caption-12 text-fg-muted pl-4">{r.note}</span>
              </span>
              <span className="t-body-14 text-fg-body">{won(r.value)}원</span>
            </li>
          ))}
          <li className="flex items-center justify-between gap-3 py-2">
            <span className="t-body-14 text-fg-strong font-semibold">
              <span className="text-fg-muted mr-1 inline-block w-3">=</span>
              최종 주문액
            </span>
            <span className="t-body-14 text-fg-strong font-semibold">{won(final)}원</span>
          </li>
        </ol>
        <div className="flex flex-col justify-center gap-2">
          <div className="bg-brand-tint flex flex-col gap-1 rounded-md px-4 py-3">
            <span className="t-body-13 text-fg-muted">
              최종 주문액 {won(final)}원 × {ex.rate}%
            </span>
            <span className="t-heading-18 text-fg-brand-strong">수수료 {won(fee)}원</span>
          </div>
          <p className="t-body-13 text-fg-muted">
            숫자는 이해를 돕기 위한 예시입니다. 실제 정산 시트는 과세 상품과 면세 상품을 한 줄씩
            따로 계산한 뒤 더합니다.
          </p>
        </div>
      </div>
    </Section>
  );
}

/** 물류수수료 기준 — 상품마다 다르다 */
function LogisticsRules() {
  return (
    <Section title="물류수수료 기준은 상품마다 다릅니다">
      <div className="grid gap-3 md:grid-cols-3">
        {LOGISTICS_RULES.map((g) => (
          <div key={g.key} className="border-line-subtle flex flex-col gap-2 rounded-md border p-3">
            <span className="flex flex-col">
              <span className="t-heading-15 text-fg-strong">{g.title}</span>
              <span className="t-caption-12 text-fg-muted">{g.help}</span>
            </span>
            <ul className="flex flex-col">
              {g.items.map((i) => (
                <li
                  key={i.name}
                  className="border-line-subtle flex items-start justify-between gap-2 border-t py-1.5"
                >
                  <span className="t-body-13 text-fg-body">
                    <span className="text-fg-muted">{i.brand}</span> {i.name}
                    {'productNos' in i && (
                      <span className="t-mono-12 text-fg-subtle ml-1 whitespace-nowrap">
                        #{i.productNos.join(' · #')}
                      </span>
                    )}
                  </span>
                  <span className="t-body-13 text-fg-strong shrink-0 text-right font-semibold">
                    {i.value}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="t-caption-12 text-fg-muted mt-2">
        모두 가맹점 주문에만 붙습니다. 직영점 주문은 뺍니다.
      </p>
    </Section>
  );
}

export default function JanghanDetail() {
  const ex = SUGUKKAL_EXAMPLE;
  const franchiseRows = ex.rows.filter((r) => !r.direct);
  const total = franchiseRows.length * ex.perUnit;

  return (
    <>
      <FeeSteps />

      <Section title="물류수수료는 이렇게 전달됩니다">
        <div className="flex flex-wrap items-center gap-2">
          {FLOW.map((f, i) => (
            <span key={f} className="flex items-center gap-2">
              {i > 0 && <ArrowRight size={14} className="text-fg-subtle" aria-hidden />}
              <span className="bg-subtle t-body-14 text-fg-strong rounded-sm px-3 py-1.5 font-semibold">
                {f}
              </span>
            </span>
          ))}
        </div>
      </Section>

      <LogisticsRules />

      <Section title={`예시 — ${ex.item} (가맹점 건당 ${won(ex.perUnit)}원)`}>
        <div className="border-line-subtle overflow-x-auto rounded-md border">
          <table className="t-body-13 w-full">
            <thead className="bg-subtle text-fg-muted">
              <tr>
                <th className="px-3 py-2 text-left font-semibold">매장</th>
                <th className="px-3 py-2 text-left font-semibold">견적서</th>
                <th className="px-3 py-2 text-right font-semibold">판매가(원)</th>
                <th className="px-3 py-2 text-right font-semibold">물류수수료(원)</th>
              </tr>
            </thead>
            <tbody>
              {ex.rows.map((r) => (
                <tr
                  key={r.store}
                  className={`border-line-subtle border-t ${r.direct ? 'text-fg-disabled' : 'text-fg-body'}`}
                >
                  <td className="px-3 py-2">
                    <span className={r.direct ? 'line-through' : ''}>{r.store}</span>
                    {r.direct && (
                      <Chip tone="neutral" className="ml-2">
                        직영 — 제외
                      </Chip>
                    )}
                  </td>
                  <td className={`px-3 py-2 ${r.direct ? 'line-through' : ''}`}>{r.group}</td>
                  <td className="px-3 py-2 text-right">
                    <Num value={r.price} />
                  </td>
                  <td className="px-3 py-2 text-right">
                    {r.direct ? '–' : <Num value={ex.perUnit} />}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-line-subtle bg-subtle border-t">
                <td colSpan={3} className="text-fg-strong px-3 py-2 font-semibold">
                  가맹점 {franchiseRows.length}곳 × {won(ex.perUnit)}원
                </td>
                <td className="px-3 py-2 text-right">
                  <Num value={total} strong />
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
        <p className="t-caption-12 text-fg-muted mt-2">
          전체 매출액은 가맹점 + 직영 전체, 물류수수료 적용 매출액은 가맹점만 걸러서 계산합니다.
        </p>
      </Section>

      <Section title="특이사항">
        <div className="grid gap-3 md:grid-cols-2">
          {JANGHAN_SPECIALS.map((s) => (
            <div
              key={s.title}
              className="border-line-subtle flex flex-col gap-2 rounded-md border p-3"
            >
              <span className="flex items-center gap-2">
                <Chip tone="warning">특이사항</Chip>
                <span className="t-heading-15 text-fg-strong">{s.title}</span>
              </span>
              <ul className="t-body-14 text-fg-body flex list-disc flex-col gap-1 pl-5">
                {s.body.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}
