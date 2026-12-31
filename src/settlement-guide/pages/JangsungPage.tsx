// 정성유통 브랜드 정산(장한유통이 정산) — 공식 · 브랜드 표 · 단계별 풀이 + 계산기 (?brand=)
import FormulaCards from '../components/FormulaCards';
import { useSearchParams } from 'react-router';
import { Banner, Card, CardHeader, Chip, Num, Page, PageHeader, Section } from '@foodcook/ui';
import PbCalculator from '../components/PbCalculator';
import { JANGSUNG_BRANDS, JANGSUNG_INCENTIVE_RATE, JANGSUNG_INTRO } from '../config/jangsung-pb';
import { productClassNotes } from '../config/product-class';
import { pct, won } from '../libs/pb-calc';
import type { PbExample } from '../types';

/** 장려금 예시 — 판매금액(부가세 포함) · 부가세를 뺀 금액 */
const EX_SALES = 110000;
const EX_NET = 100000;

/** 예시 상품이 없는 브랜드(본사 지급액 없음)의 계산기 시작 값 */
const DEFAULT_EXAMPLE: PbExample = {
  item: '가상 상품(이해를 돕는 숫자)',
  qty: 10,
  unitPrice: EX_SALES / 10,
  unitCost: 0,
};

const sinceLabel = (s?: string) => (s ? `${Number(s.slice(5))}월부터` : null);

export default function JangsungPage() {
  const [params, setParams] = useSearchParams();
  const selected = JANGSUNG_BRANDS.find((b) => b.id === params.get('brand')) ?? JANGSUNG_BRANDS[0];
  const example = selected.example ?? DEFAULT_EXAMPLE;
  // 분류 예외(product-class.ts)도 특이사항에 함께 보여 준다
  const notes = [...selected.notes, ...productClassNotes(selected.name)];

  const pick = (id: string) => {
    const next = new URLSearchParams(params);
    next.set('brand', id);
    setParams(next, { replace: true });
  };

  return (
    <Page>
      <PageHeader title="정성유통 브랜드 정산" description={JANGSUNG_INTRO.join(' ')} />

      <FormulaCards />

      <Card>
        <CardHeader
          title={`모든 정성유통 브랜드에서 정성유통 장려금 ${JANGSUNG_INCENTIVE_RATE}%가 빠집니다`}
          subtitle="장려금은 장한유통이 냅니다. 본사 지급액과 별도라 본사 지급액은 달라지지 않습니다."
        />
        <p className="t-body-14 text-fg-body">
          본사 지급액(PB · NB)이 없는 브랜드도, 정성유통 공통 견적서를 쓰는 매장도 똑같이 빠집니다.
        </p>
        <p className="t-body-14 text-fg-body mt-1">
          PB · NB 를 합친 전체 매출에서 부가세를 뺀 금액에 {JANGSUNG_INCENTIVE_RATE}%를 곱합니다.
          면세 상품은 판매금액에 그대로 곱합니다.
        </p>
        <p className="t-body-14 text-fg-body mt-1">
          예) 과세 상품을 {won(EX_SALES)}원 팔면 부가세를 뺀 {won(EX_NET)}원 ×{' '}
          {JANGSUNG_INCENTIVE_RATE}% = {won(pct(EX_NET, JANGSUNG_INCENTIVE_RATE))}원이 빠집니다.
        </p>
      </Card>

      <Card padded={false}>
        <div className="px-5 pt-4">
          <CardHeader
            title="브랜드별 기준"
            subtitle="줄을 누르면 아래에서 예시와 계산기를 봅니다."
          />
        </div>
        <div className="overflow-x-auto">
          <table className="t-body-14 w-full">
            <thead className="bg-subtle text-fg-muted t-body-13">
              <tr>
                <th className="px-5 py-2 text-left font-semibold">브랜드</th>
                <th className="px-3 py-2 text-right font-semibold">PB 장한 마진</th>
                <th className="px-3 py-2 text-right font-semibold">NB 본사 지급</th>
                <th className="px-3 py-2 text-right font-semibold">정성유통 장려금</th>
                <th className="px-5 py-2 text-left font-semibold">시작</th>
              </tr>
            </thead>
            <tbody>
              {JANGSUNG_BRANDS.map((b) => (
                <tr
                  key={b.id}
                  tabIndex={0}
                  aria-selected={b.id === selected.id}
                  onClick={() => pick(b.id)}
                  onKeyDown={(e) => e.key === 'Enter' && pick(b.id)}
                  className={`border-line-subtle cursor-pointer border-t ${
                    b.id === selected.id ? 'bg-row-selected' : 'hover:bg-row-hover'
                  }`}
                >
                  <td className="text-fg-strong px-5 py-2 font-semibold">{b.name}</td>
                  <td className="px-3 py-2 text-right">
                    {b.pbMargin != null ? <Num value={b.pbMargin} unit="%" /> : '없음'}
                  </td>
                  <td className="px-3 py-2 text-right">
                    {b.nbRate != null ? <Num value={b.nbRate} unit="%" /> : '없음'}
                  </td>
                  <td className="px-3 py-2 text-right">
                    <Num value={JANGSUNG_INCENTIVE_RATE} unit="%" />
                  </td>
                  <td className="px-5 py-2">
                    {sinceLabel(b.since) ? (
                      <Chip tone="info">{sinceLabel(b.since)}</Chip>
                    ) : (
                      <span className="text-fg-muted">–</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <CardHeader
          title={`${selected.name} 계산해 보기`}
          subtitle={`예시 상품: ${example.item}`}
        />
        <div className="flex flex-col gap-5">
          {selected.pbMargin == null && (
            <Banner tone="info">
              {selected.name}은(는) 본사 지급액이 없고 정성유통 장려금 {JANGSUNG_INCENTIVE_RATE}%만
              빠집니다.
            </Banner>
          )}
          <PbCalculator key={selected.id} example={example} marginRate={selected.pbMargin} />
          {!!notes.length && (
            <Section title="특이사항">
              <ul className="t-body-14 text-fg-body flex list-disc flex-col gap-1 pl-5">
                {notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </Section>
          )}
        </div>
      </Card>
    </Page>
  );
}
