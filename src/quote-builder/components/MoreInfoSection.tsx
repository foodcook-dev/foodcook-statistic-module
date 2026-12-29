// 더 보기(접힘) — 견적서 밖 주문 상품 · 카테고리 할인 규칙 · 뺀 상품 · 간선비 참고
import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Button, Card, CardHeader, Chip, DataTable, Num, Section } from '@foodcook/ui';
import { TRUNK_REGIONS, TRUNK_TRIP_COST } from '@/settlement-guide/config/trunk';
import { COST_TERM, HELP, L } from '../config/labels';
import type { EstimateMeta, QuoteCalc, QuoteDraft, SalesData } from '../types';

export default function MoreInfoSection({
  draft,
  calc,
  meta,
  sales,
}: {
  draft: QuoteDraft;
  calc: QuoteCalc;
  meta?: EstimateMeta;
  sales?: SalesData;
}) {
  const [open, setOpen] = useState(false);
  const hidden = draft.lines.filter((l) => l.mode === 'hidden');
  return (
    <Card>
      <CardHeader
        title="더 보기"
        subtitle={`${L.extra} ${draft.extras.length}개 · 카테고리 할인 규칙 ${meta?.categoryRules.length ?? 0}개 · 숨김 상품 ${hidden.length}개 · 간선비 참고`}
        action={
          <Button
            size="sm"
            variant="ghost"
            iconRight={open ? ChevronUp : ChevronDown}
            onClick={() => setOpen(!open)}
          >
            {open ? '접기' : '펼치기'}
          </Button>
        }
      />
      {open && (
        <div className="flex flex-col gap-6">
          <Section title="간선비 참고 — 멀리 있는 매장에 보낼 때">
            <p className="t-body-13 text-fg-body">{COST_TERM.trunk.help}</p>
            <ol className="t-body-13 text-fg-body mt-2 flex list-decimal flex-col gap-1 pl-5">
              <li>
                트럭비 — 장한 창고 → 대구센터 트럭(1번 {TRUNK_TRIP_COST.toLocaleString('ko-KR')}
                원)을 한 달치 모아 나눕니다. 12월은 물건값의 5.8% 입니다.
              </li>
              <li>
                간선업체 몫 — 대구센터 → 매장은 간선업체가 배송하고, 물건값의{' '}
                {TRUNK_REGIONS.gyeonggi.note} {TRUNK_REGIONS.gyeonggi.rate}% ·{' '}
                {TRUNK_REGIONS.gyeongbuk.note} {TRUNK_REGIONS.gyeongbuk.rate}% 를 가져갑니다(제주는
                파레트당 따로).
              </li>
            </ol>
            <p className="t-caption-12 text-fg-muted mt-2">
              정리하면 간선비는 간선으로 보낸 물건값의 경기 13.5% · 경북 11.8% 입니다(12월 기준).
              간선 매장이 많은 브랜드는 견적가를 정할 때 이만큼 마진을 더 남겨야 합니다. 브랜드별
              실제 금액은 장한 마진 대시보드 「확인 필요 → 간선비」에서 봅니다.
            </p>
          </Section>
          <Section title={L.extra}>
            <p className="t-caption-12 text-fg-muted mb-2">
              {HELP.extra} 가격은 카테고리 규칙으로 정해져서 고칠 수 없고, 물류수수료 · 장려금은 ②
              단계에서 붙일 수 있습니다. ({sales?.label ?? '최근 90일'})
            </p>
            <DataTable
              dense
              rows={draft.extras}
              rowKey={(x) => String(x.productId)}
              columns={[
                { key: 'name', header: '상품', render: (x) => x.name },
                {
                  key: 'list',
                  header: '기본가(원)',
                  align: 'right',
                  render: (x) => <Num value={x.listPrice} />,
                },
                {
                  key: 'rule',
                  header: '적용 가격(원)',
                  align: 'right',
                  render: (x) => (
                    <span className="inline-flex items-center gap-1">
                      <Chip tone="neutral" variant="outline">
                        {x.ruleLabel}
                      </Chip>
                      <Num value={x.rulePrice} />
                    </span>
                  ),
                },
                {
                  key: 'avg',
                  header: '실제 평균 결제가(원)',
                  align: 'right',
                  render: (x) => <Num value={x.avgPrice} />,
                },
                {
                  key: 'qty',
                  header: '한 달 수량',
                  align: 'right',
                  render: (x) => <Num value={x.monthlyQty} digits={1} />,
                },
                {
                  key: 'final',
                  header: '최종 견적가(원)',
                  align: 'right',
                  render: (x) => (
                    <Num value={calc.extras[`x${x.productId}`]?.final ?? null} strong />
                  ),
                },
              ]}
            />
          </Section>
          <Section title="카테고리 할인 규칙">
            <p className="t-caption-12 text-fg-muted mb-2">
              견적서 밖 주문 상품에만 쓰이는 규칙입니다. 견적서 상품에는 걸리지 않습니다.
            </p>
            <DataTable
              dense
              rows={meta?.categoryRules ?? []}
              rowKey={(r) => r.category}
              columns={[
                { key: 'cat', header: '카테고리', render: (r) => r.category },
                {
                  key: 'rate',
                  header: '규칙',
                  render: (r) =>
                    r.rate >= 0 ? `기본가에서 ${r.rate}% 할인` : `기본가보다 ${-r.rate}% 비싸게`,
                },
                { key: 'partner', header: '판매파트너', render: (r) => r.partner },
              ]}
            />
          </Section>
          <Section title="숨김 상품">
            {hidden.length ? (
              <ul className="t-body-13 text-fg-body flex flex-col gap-1">
                {hidden.map((l) => (
                  <li key={l.id}>{l.name} — 합계에서 빠집니다</li>
                ))}
              </ul>
            ) : (
              <p className="t-body-13 text-fg-muted">없습니다</p>
            )}
          </Section>
        </div>
      )}
    </Card>
  );
}
