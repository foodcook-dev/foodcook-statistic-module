// 처음 보는 분께 — 돈의 흐름 · 용어 사전 (?term= 으로 용어 하나를 강조)
import { useEffect } from 'react';
import { useSearchParams } from 'react-router';
import { Banner, Card, CardHeader, Page, PageHeader } from '@foodcook/ui';
import MoneyFlow from '../components/MoneyFlow';
import { TERMS } from '../config/labels';

export default function HomePage() {
  const [params] = useSearchParams();
  const term = params.get('term');

  // 검색에서 용어를 고르면 그 용어로 내려간다
  useEffect(() => {
    if (term) document.getElementById(`term-${term}`)?.scrollIntoView({ block: 'center' });
  }, [term]);

  return (
    <Page>
      <PageHeader
        title="정산 백과사전"
        description="정산을 처음 맡는 분도 이 페이지만 보고 '누가 · 누구에게 · 얼마를' 주는지 알 수 있도록 정리했습니다."
      />
      <Banner tone="info">
        위 검색칸에 브랜드 이름을 넣으면 그 브랜드가 걸린 정산을 한 번에 볼 수 있습니다.
      </Banner>

      <MoneyFlow />

      <Card>
        <CardHeader
          title="먼저 알아 둘 용어"
          subtitle="정산 시트와 대화에서 자주 나오는 말입니다."
          count={TERMS.length}
        />
        <dl className="grid gap-3 md:grid-cols-2">
          {TERMS.map((t) => (
            <div
              key={t.id}
              id={`term-${t.id}`}
              className={`flex flex-col gap-1 rounded-md border p-3 ${
                term === t.id ? 'border-line-brand bg-brand-tint' : 'border-line-subtle'
              }`}
            >
              <dt className="t-heading-15 text-fg-strong">
                {t.word}
                {t.aka && (
                  <span className="t-caption-12 text-fg-muted ml-2 font-normal">
                    = {t.aka.join(', ')}
                  </span>
                )}
              </dt>
              <dd className="t-body-14 text-fg-body">{t.meaning}</dd>
              {t.example && <dd className="t-body-13 text-fg-muted">예) {t.example}</dd>}
            </div>
          ))}
        </dl>
      </Card>
    </Page>
  );
}
