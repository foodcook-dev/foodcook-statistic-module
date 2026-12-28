// 한 달 합계 — 매출 + 물류수수료 + 장려금 = 청구액, 그리고 이익률 · 상품 수
import { LedgerCard, StatTile } from '@foodcook/ui';
import { L } from '../config/labels';
import type { SetTotals } from '../types';

export default function SummaryLedger({ totals, title }: { totals: SetTotals; title?: string }) {
  return (
    <div className="desktop:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] grid gap-4">
      <LedgerCard
        unit="원"
        rows={[
          {
            key: 'sales',
            label: title ?? L.monthlySales,
            value: totals.estimate,
            hint: '견적가 × 한 달 예상 수량',
          },
          { key: 'logistics', label: L.logistics, value: totals.logistics, op: '+' },
          { key: 'incentive', label: L.incentive, value: totals.incentive, op: '+' },
          { key: 'final', label: L.monthlyBill, value: totals.final, op: '=' },
        ]}
      />
      <div className="grid grid-cols-2 gap-3">
        <StatTile
          size="sm"
          label={`${L.margin}(실제 매입가 기준)`}
          value={totals.marginRate == null ? null : `${totals.marginRate}%`}
        />
        <StatTile size="sm" label="합계에 들어간 상품" value={totals.included} unit="개" />
        <StatTile
          size="sm"
          label={L.noSales}
          value={totals.noSales}
          unit="개"
          footer={<span className="t-caption-12 text-fg-muted">0개로 계산(오류 아님)</span>}
        />
        <StatTile
          size="sm"
          label={L.needsFix}
          value={totals.excluded}
          unit="개"
          footer={<span className="t-caption-12 text-fg-muted">합계에서 빠짐</span>}
        />
      </div>
    </div>
  );
}
