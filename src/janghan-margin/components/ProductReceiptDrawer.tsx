// 상품 상세 — 1개당 영수증(판매가 − 빠지는 돈 = 장한 몫 − 매입가 = 마진) · 7일 · 12월 합계 · 정산가 지정 · 간선 · 주문 내역
import { useState } from 'react';
import { Banner, Chip, Drawer, KV, Num, Section, Select, Tooltip } from '@foodcook/ui';
import { won } from '@/settlement-guide/libs/pb-calc';
import {
  COST_SOURCE_LABEL,
  DEDUCTION_KEYS,
  DEDUCTION_LABEL,
  FLAG,
  STORE_TYPE_LABEL,
  TERM,
} from '../config/labels';
import { GROUP_LABEL } from '../config/rules';
import type { ViewRow } from '../hooks/useMarginData';
import FlagChip from './FlagChip';
import OrderList from './OrderList';
import TermLabel from './TermLabel';
import { sumDeductions } from '../libs/margin-calc';
import type { MarginRow, PeriodResult } from '../types';

const rowLabel = (r: MarginRow) =>
  `${r.quoteName} · ${STORE_TYPE_LABEL[r.storeType]}${r.cardPayment ? ' · 카드결제' : ''} (12월 ${r.q30}개)`;

export default function ProductReceiptDrawer({
  view,
  onClose,
}: {
  view?: ViewRow;
  onClose: () => void;
}) {
  return (
    <Drawer
      open={!!view}
      onOpenChange={(o) => !o && onClose()}
      title={view?.name ?? ''}
      subtitle={view ? `#${view.productId} · ${view.brand}` : undefined}
      chips={
        view && (
          <span className="flex flex-wrap gap-1">
            {view.main.groups.map((g) => (
              <Chip key={g} tone="neutral" variant="outline">
                {GROUP_LABEL[g]}
              </Chip>
            ))}
            {view.main.pbType &&
              (view.main.override?.exclusive ? (
                <Tooltip content={TERM.exclusive.help}>
                  <span tabIndex={0} className="inline-flex rounded-full">
                    <Chip tone="neutral" variant="outline">
                      전용상품(본사 정산)
                    </Chip>
                  </span>
                </Tooltip>
              ) : (
                <Tooltip content="ERP 상품 타입으로 나눴습니다('전용' = PB 전용상품, 나머지 = NB 일반상품).">
                  <span tabIndex={0} className="inline-flex rounded-full">
                    <Chip tone="neutral" variant="outline">
                      {view.main.pbType === 'PB' ? 'PB 전용상품' : 'NB 일반상품'}
                    </Chip>
                  </span>
                </Tooltip>
              ))}
            {view.flags.map((f) => (
              <FlagChip key={f} flag={f} />
            ))}
          </span>
        )
      }
      width={720}
    >
      {view && <Body key={view.key} view={view} />}
    </Drawer>
  );
}

function Body({ view }: { view: ViewRow }) {
  const [pick, setPick] = useState(view.main.key);
  const row = view.rows.find((r) => r.key === pick) ?? view.main;
  const u = row.unit;
  const lines = [
    {
      sign: '',
      label: u.priceSource === 'quote' ? '판매가(견적서)' : '판매가(12월 평균)',
      value: u.price,
    },
    ...DEDUCTION_KEYS.filter((k) => u.deductions[k] !== 0).map((k) => ({
      sign: '−',
      label: DEDUCTION_LABEL[k],
      value: u.deductions[k],
    })),
    { sign: '=', label: '장한 몫', value: u.share, strong: true },
    { sign: '−', label: row.override ? '실제 원가' : '매입가', value: u.cost },
    { sign: '=', label: '1개당 마진', value: u.margin, strong: true },
  ];

  return (
    <div className="flex flex-col gap-6">
      {view.rows.length > 1 && (
        <Select
          aria-label="견적서 고르기"
          value={pick}
          onChange={setPick}
          options={view.rows.map((r) => ({ value: r.key, label: rowLabel(r) }))}
        />
      )}

      <Section title="1개 팔면">
        <ol className="border-line-subtle flex flex-col rounded-md border px-4 py-2">
          {lines.map((l) => (
            <li
              key={l.label}
              className={`border-line-subtle flex items-center gap-2 py-1.5 [&+&]:border-t ${
                l.strong ? 'text-fg-strong font-semibold' : 'text-fg-body'
              }`}
            >
              <span className="t-body-13 text-fg-muted w-3 shrink-0">{l.sign}</span>
              <span className="t-body-14 flex-1">{l.label}</span>
              {l.value == null ? (
                <span className="t-body-14 text-fg-muted">모름</span>
              ) : (
                <Num value={l.value} unit="원" strong={l.strong} />
              )}
            </li>
          ))}
        </ol>
        <ul className="t-caption-12 text-fg-muted mt-2 flex list-disc flex-col gap-0.5 pl-5">
          {row.basis.map((b) => (
            <li key={b.text}>{b.text}</li>
          ))}
          <li>
            매입가: {COST_SOURCE_LABEL[row.costSource] ?? row.costSource}
            {row.validFrom ? ` · 판매가 · 매입가 기준일 ${row.validFrom}` : ''}
          </li>
        </ul>
      </Section>

      <Section title="얼마나 팔려서 얼마 남겼나">
        <div className="grid gap-3 sm:grid-cols-2">
          <PeriodBox title="최근 7일" p={row.p7} />
          <PeriodBox title="12월" p={row.p30} />
        </div>
        {view.rows.length > 1 && (
          <p className="t-caption-12 text-fg-muted mt-2">
            위는 고른 견적서 하나의 숫자입니다. 이 상품 전체({view.rows.length}개 합계)는 7일{' '}
            {won(view.q7)}개 · 12월 {won(view.q30)}개, 12월 순마진{' '}
            {view.margin30 == null ? '모름' : `${won(view.margin30)}원`}입니다.
          </p>
        )}
      </Section>

      {row.override && <OverrideSection row={row} />}
      {row.trunk30 && <TrunkSection row={row} />}

      <Section title="주문 내역">
        <OrderList key={row.key} rowKey={row.key} />
      </Section>

      <Section title="정보">
        <KV
          dense
          labelWidth={140}
          rows={[
            { label: '파트너사', value: row.partnerName ?? '–' },
            { label: '과세 구분', value: row.taxType === 'taxable' ? '과세' : '면세' },
            { label: 'ERP 상품 타입', value: row.productType },
            row.bundle && {
              label: '묶음상품',
              value: `낱개 #${row.bundle.individualId} ${won(row.bundle.individualCost)}원 × ${row.bundle.units}개 = ${won(row.bundle.cost)}원 (ERP 묶음 매입가 ${row.bundle.ownCost == null ? '없음' : `${won(row.bundle.ownCost)}원`})`,
            },
            {
              label: '견적서',
              value: row.inQuote ? row.quoteName : `${row.quoteName}(견적서에 없는 상품)`,
            },
            {
              label: <TermLabel label={FLAG.cost_fallback.label} help={FLAG.cost_fallback.help} />,
              value: row.fb30
                ? `${won(row.fb30)}개 — 주문할 때 매입가가 기록되지 않아 지금 매입가로 계산함`
                : '없음',
            },
            row.es30 > 0 && {
              label: <TermLabel label={FLAG.cost_estimate.label} help={FLAG.cost_estimate.help} />,
              value: `${won(row.es30)}개 — 주문할 때 매입가가 기록되지 않아 판매가 × 85% 로 계산함`,
            },
          ]}
        />
      </Section>
    </div>
  );
}

/** 정산가 지정 상품 — ERP 매입가 · 실제 원가 · 본사에 보여 주는 매입가 · 차이 */
function OverrideSection({ row }: { row: MarginRow }) {
  const o = row.override!;
  const gap = o.actual != null && o.settle != null ? o.settle - o.actual : null;
  const y = o.yieldInput;
  const money = (v: number | null) => (v == null ? '아직 모름' : `${won(v)}원`);
  return (
    <Section title="정산가 지정 상품">
      <p className="t-body-13 text-fg-body mb-2">{o.memo}</p>
      <KV
        dense
        labelWidth={170}
        rows={[
          { label: 'ERP 매입가', value: money(o.erp) },
          {
            label:
              o.how === 'yield' ? (
                <TermLabel label={TERM.actualYield.label} help={TERM.actualYield.help} />
              ) : (
                '실제 원가'
              ),
            value:
              o.how === 'yield' && y
                ? o.actual == null
                  ? `값이 필요합니다 — 원물(${y.rawLabel}) 값 ${money(y.rawCost)} · 손질비 ${money(y.processingCost)} · 나온 개수 ${y.units == null ? '아직 모름' : `${won(y.units)}개`}`
                  : `(${won(y.rawCost!)} + ${won(y.processingCost!)}) ÷ ${won(y.units!)}개 = ${won(o.actual)}원`
                : o.how === 'erp'
                  ? `${money(o.actual)} (ERP 와 같음)`
                  : money(o.actual),
          },
          {
            label: <TermLabel label={TERM.settle.label} help={TERM.settle.help} />,
            value: money(o.settle),
          },
          gap
            ? {
                label: '장한에 더 남는 돈',
                value: `1개당 ${won(gap)}원 × 12월 ${won(row.q30)}개 = ${won(gap * row.q30)}원 (위 1개당 마진에 이미 들어 있습니다)`,
              }
            : null,
        ]}
      />
    </Section>
  );
}

/** 간선 판매분 — 12월 간선비가 어떻게 나왔는지 */
function TrunkSection({ row }: { row: MarginRow }) {
  const t = row.trunk30!;
  return (
    <Section title="간선으로 보낸 판매(12월)">
      <KV
        dense
        labelWidth={170}
        rows={[
          {
            label: <TermLabel label={TERM.trunkStore.label} help={TERM.trunkStore.help} />,
            value: `${t.stores}곳에 ${won(t.qty)}개 · 물건값 ${won(t.sales)}원`,
          },
          {
            label: <TermLabel label={TERM.trunkFixed.label} help={TERM.trunkFixed.help} />,
            value: `${won(t.fixed)}원`,
          },
          {
            label: <TermLabel label={TERM.trunkRegional.label} help={TERM.trunkRegional.help} />,
            value: `${won(t.regional)}원`,
          },
          {
            label: <TermLabel label={TERM.trunk.label} help={TERM.trunk.help} />,
            value:
              t.perUnit != null
                ? `${won(t.total)}원 (간선으로 보낸 ${won(t.qty)}개 × 1개당 약 ${won(t.perUnit)}원)`
                : `${won(t.total)}원`,
          },
        ]}
      />
      {/* 중요한 안내 — 1개당 마진과 12월 순마진이 왜 다른지 */}
      <Banner tone="warning" className="mt-3">
        <span className="flex flex-col gap-1">
          <b>간선비는 「12월」 순마진에만 빠져 있습니다</b>
          <span>
            맨 위 「1개 팔면」 마진에는 간선비가 없습니다. 이 상품은 12월 {won(row.q30)}개 중{' '}
            {won(t.qty)}개만 간선으로 갔습니다. 간선으로 가지 않는 매장에서 팔린 것은 간선비가
            없어서, 1개 값에 넣으면 모든 매장 마진이 틀려집니다.
          </span>
        </span>
      </Banner>
    </Section>
  );
}

function PeriodBox({ title, p }: { title: string; p: PeriodResult }) {
  return (
    <div className="border-line-subtle flex flex-col gap-1 rounded-md border p-3">
      <span className="t-body-13 text-fg-muted">
        {title} · {won(p.qty)}개
      </span>
      <span className="t-heading-18 text-fg-strong">
        {p.margin == null ? '모름' : <Num value={p.margin} unit="원" strong />}
      </span>
      <span className="t-caption-12 text-fg-muted">
        순매출 {won(p.net)} − 빠지는 돈 {won(sumDeductions(p.deductions))}
        {p.deductions.trunk ? `(간선비 ${won(p.deductions.trunk)} 포함)` : ''} − 매입{' '}
        {p.cost == null ? '모름' : won(p.cost)}
      </span>
    </div>
  );
}
