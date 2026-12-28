// 장한유통(정성유통) PB 정산 — 공식 · 브랜드 표 · 단계별 풀이 + 계산기 (?brand=)
import { useSearchParams } from 'react-router';
import { Banner, Card, CardHeader, Chip, Num, Page, PageHeader, Section } from '@foodcook/ui';
import PbCalculator from '../components/PbCalculator';
import { JANGSUNG_BRANDS, JANGSUNG_INTRO } from '../config/jangsung-pb';

const sinceLabel = (s?: string) => (s ? `${Number(s.slice(5))}월부터` : null);

export default function JangsungPage() {
  const [params, setParams] = useSearchParams();
  const selected = JANGSUNG_BRANDS.find((b) => b.id === params.get('brand')) ?? JANGSUNG_BRANDS[0];

  const pick = (id: string) => {
    const next = new URLSearchParams(params);
    next.set('brand', id);
    setParams(next, { replace: true });
  };

  return (
    <Page>
      <PageHeader title="장한유통 PB 정산" description={JANGSUNG_INTRO.join(' ')} />

      <Card>
        <CardHeader title="정산 공식" />
        <div className="grid gap-3 md:grid-cols-2">
          <div className="bg-subtle flex flex-col gap-1 rounded-md p-4">
            <span className="t-caption-12 text-fg-muted">PB(전용) 상품</span>
            <span className="t-heading-16 text-fg-strong">
              본사 지급액 = 총 판매금액 − 매입원가 − 장한 마진
            </span>
            <span className="t-body-13 text-fg-muted">
              장한 마진 = 총 판매금액 × 브랜드별 마진율. 매입원가 = 매입단가 × 판매수량
            </span>
          </div>
          <div className="bg-subtle flex flex-col gap-1 rounded-md p-4">
            <span className="t-caption-12 text-fg-muted">NB(범용) 상품</span>
            <span className="t-heading-16 text-fg-strong">본사 지급액 = 판매금액 × 브랜드별 %</span>
            <span className="t-body-13 text-fg-muted">NB 지급이 없는 브랜드도 있습니다.</span>
          </div>
        </div>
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
          subtitle={selected.example ? `예시 상품: ${selected.example.item}` : undefined}
        />
        <div className="flex flex-col gap-5">
          {selected.example && selected.pbMargin != null ? (
            <PbCalculator
              key={selected.id}
              example={selected.example}
              marginRate={selected.pbMargin}
            />
          ) : (
            <Banner tone="info">{selected.name}은(는) 물류수수료 · 장려금이 없습니다.</Banner>
          )}
          {!!selected.notes.length && (
            <Section title="특이사항">
              <ul className="t-body-14 text-fg-body flex list-disc flex-col gap-1 pl-5">
                {selected.notes.map((n) => (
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
