// 요약 숫자 — 12월 순매출 · 빠지는 돈 · 매입 · 12월 순마진 · 7일 순마진 · 순마진율
import { StatTile } from '@foodcook/ui';
import { won } from '@/settlement-guide/libs/pb-calc';
import { sumDeductions, type Totals } from '../libs/margin-calc';

export default function KpiTiles({ t30, t7 }: { t30: Totals; t7: Totals }) {
  const share = (n: number) => (t30.net ? `순매출의 ${((n / t30.net) * 100).toFixed(1)}%` : '');
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      <StatTile
        size="sm"
        label="12월 순매출"
        value={t30.net}
        unit="원"
        footer={
          <Foot>
            판매 {won(t30.sales)} − 환불 {won(t30.refund)}
          </Foot>
        }
      />
      <StatTile
        size="sm"
        label="빠지는 돈"
        value={sumDeductions(t30.deductions)}
        unit="원"
        footer={
          <Foot>
            {share(sumDeductions(t30.deductions))}
            {t30.deductions.trunk ? ` · 간선비 ${won(t30.deductions.trunk)} 포함` : ''}
          </Foot>
        }
      />
      <StatTile
        size="sm"
        label="매입"
        value={t30.cost}
        unit="원"
        footer={<Foot>{share(t30.cost)}</Foot>}
      />
      <StatTile
        size="sm"
        label="12월 장한 순마진"
        value={t30.margin}
        unit="원"
        footer={<Foot>{won(t30.qty)}개 판매</Foot>}
      />
      <StatTile
        size="sm"
        label="7일 장한 순마진"
        value={t7.margin}
        unit="원"
        footer={<Foot>{won(t7.qty)}개 판매</Foot>}
      />
      <StatTile
        size="sm"
        label="순마진율"
        value={t30.marginRate == null ? null : t30.marginRate.toFixed(1)}
        unit="%"
        footer={<Foot>순마진 ÷ 순매출</Foot>}
      />
    </div>
  );
}

function Foot({ children }: { children: React.ReactNode }) {
  return <span className="t-caption-12 text-fg-muted">{children}</span>;
}
