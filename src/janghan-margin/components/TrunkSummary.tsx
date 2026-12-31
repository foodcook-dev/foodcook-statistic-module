// 간선비 요약 — 한 달 트럭비 % + 간선업체 % (3단계 그림) · 날짜별 · 매장별
// 브랜드를 고르면 그 브랜드 매장의 간선만 보인다(트럭비 % 는 한 달 전체 간선 매출로 정해 브랜드와 상관없이 같다)
// 매장 이름은 meta 응답의 storeNames(orders.json 이 있을 때만 채워진다) — 없으면 "매장 #id"
import { useMemo, useState } from 'react';
import {
  Card,
  CardHeader,
  Cell2,
  Chip,
  DataTable,
  Num,
  Segmented,
  type Column,
} from '@foodcook/ui';
import {
  TRUNK_REGIONS,
  TRUNK_TRIP_COST,
  trunkPending,
  trunkRate,
  trunkRegion,
} from '@/settlement-guide/config/trunk';
import { pct, truckRate, won } from '@/settlement-guide/libs/pb-calc';
import { TERM } from '../config/labels';
import type { Totals } from '../libs/margin-calc';
import type { MarginMeta } from '../types';
import TermLabel from './TermLabel';

interface DayRow {
  date: string;
  stores: number;
  sales: number;
  fixed: number;
  regional: number;
}
interface StoreRow {
  id: number;
  days: number;
  sales: number;
  fixed: number;
  regional: number;
}

/** 간선업체 % — 경기 · 경북(제주는 파레트당이라 % 가 없다) */
const GG = TRUNK_REGIONS.gyeonggi.rate ?? 0;
const GB = TRUNK_REGIONS.gyeongbuk.rate ?? 0;
const w1 = (v: number) => `${v.toFixed(1).replace(/\.0$/, '')}%`;
const rate = (cost: number, sales: number) =>
  sales ? `${((cost / sales) * 100).toFixed(1)}%` : '–';

function Step({ no, title, body }: { no: number; title: string; body: string }) {
  return (
    <div className="border-line-subtle bg-surface flex flex-1 basis-48 flex-col gap-1 rounded-md border px-3 py-2">
      <span className="t-body-13 text-fg-strong font-semibold">
        {no}. {title}
      </span>
      <span className="t-caption-12 text-fg-muted">{body}</span>
    </div>
  );
}

export default function TrunkSummary({
  meta,
  t30,
  brand = 'all',
  storeBrand = {},
  storeOk,
  storeNames = {},
}: {
  meta: MarginMeta;
  t30: Totals;
  /** 위 필터에서 고른 브랜드 — 'all' 이면 전체 */
  brand?: string;
  /** 간선 매장 id → 브랜드 */
  storeBrand?: Record<number, string>;
  /** 위 필터의 매장 묶음 · 손님 유형에 맞는 매장인지 — 없으면 모두 */
  storeOk?: (id: number) => boolean;
  /** 간선 매장 id → 매장 이름 */
  storeNames?: Record<number, string>;
}) {
  const picked = brand !== 'all' || !!storeOk;
  /** 문구에 넣는 말 — 브랜드를 골랐으면 「OO 매장」, 수수료 구분 · 판매사업자만 걸렸으면 「고른 매장」 */
  const who = brand !== 'all' ? `${brand} 매장` : '고른 매장';
  const [view, setView] = useState<'day' | 'store'>('day');

  const { days, stores, total, truck, month } = useMemo(() => {
    // 트럭비는 한 달 단위 — 트럭비 % = 495,000 × 간선 횟수 ÷ 한 달 간선 매출. 날짜 · 매장은 매출 × 트럭비 %
    const monthSales = meta.trunk.days.reduce(
      (a, d) => a + Object.values(d.sales).reduce((x, v) => x + v, 0),
      0,
    );
    const truck = truckRate({
      tripCost: TRUNK_TRIP_COST,
      trips: meta.trunk.days.length,
      sales: monthSales,
    });
    const days: DayRow[] = [];
    const st = new Map<number, StoreRow>();
    for (const d of meta.trunk.days) {
      const entries = Object.entries(d.sales)
        .map(([id, v]) => [Number(id), v] as const)
        .filter(([id]) => brand === 'all' || storeBrand[id] === brand)
        .filter(([id]) => !storeOk || storeOk(id));
      if (!entries.length) continue;
      const daySales = entries.reduce((a, [, v]) => a + v, 0);
      let regional = 0;
      for (const [id, v] of entries) {
        const s = st.get(id) ?? { id, days: 0, sales: 0, fixed: 0, regional: 0 };
        s.days += 1;
        s.sales += v;
        const r = pct(v, trunkRate(id));
        s.regional += r;
        regional += r;
        st.set(id, s);
      }
      days.push({
        date: d.date,
        stores: entries.length,
        sales: daySales,
        fixed: Math.round((daySales * truck) / 100),
        regional,
      });
    }
    const stores = [...st.values()]
      .map((s) => ({ ...s, fixed: Math.round((s.sales * truck) / 100) }))
      .sort((a, b) => b.fixed + b.regional - (a.fixed + a.regional));
    const sales = days.reduce((a, d) => a + d.sales, 0);
    const total = {
      sales,
      fixed: picked
        ? days.reduce((a, d) => a + d.fixed, 0)
        : TRUNK_TRIP_COST * meta.trunk.days.length,
      regional: days.reduce((a, d) => a + d.regional, 0),
    };
    const month = {
      sales: monthSales,
      fixed: TRUNK_TRIP_COST * meta.trunk.days.length,
      trips: meta.trunk.days.length,
    };
    return { days, stores, total, truck, month };
  }, [meta, picked, brand, storeBrand, storeOk]);

  const sum = total.fixed + total.regional;
  /** 간선업체 금액을 아직 모르는 매장(제주 등) — 트럭비만 넣었다 */
  const pending = stores.filter((r) => trunkPending(r.id));
  const pendingSales = pending.reduce((a, r) => a + r.sales, 0);
  const money = (key: 'fixed' | 'regional', label: string, help: string) => ({
    key,
    header: <TermLabel label={label} help={help} />,
    align: 'right' as const,
    width: 130,
    render: (r: DayRow | StoreRow) => <Num value={r[key]} />,
  });

  const dayCols: Column<DayRow>[] = [
    { key: 'date', header: '간선 나간 날', width: 120, render: (r) => r.date },
    {
      key: 'stores',
      header: '받은 매장',
      align: 'right',
      width: 90,
      render: (r) => `${r.stores}곳`,
    },
    {
      key: 'sales',
      header: '보낸 물건값',
      align: 'right',
      width: 120,
      render: (r) => <Num value={r.sales} />,
    },
    money('fixed', '트럭비', TERM.trunkFixed.help),
    money('regional', '간선업체 운송비', TERM.trunkRegional.help),
    {
      key: 'total',
      header: '간선비',
      align: 'right',
      width: 110,
      render: (r) => <Num value={r.fixed + r.regional} strong />,
    },
    {
      key: 'rate',
      header: '물건값 대비',
      align: 'right',
      width: 90,
      render: (r) => rate(r.fixed + r.regional, r.sales),
    },
  ];
  const storeCols: Column<StoreRow>[] = [
    {
      key: 'name',
      header: '매장',
      minWidth: 200,
      render: (r) => (
        <Cell2
          main={storeNames[r.id] ?? `매장 #${r.id}`}
          sub={(() => {
            const region = trunkRegion(r.id);
            if (!region) return '지역 미정 · 간선비 미정';
            const info = TRUNK_REGIONS[region];
            return info.rate == null ? `${info.label} · 간선비 미정` : info.label;
          })()}
        />
      ),
    },
    { key: 'days', header: '받은 날', align: 'right', width: 80, render: (r) => `${r.days}일` },
    {
      key: 'sales',
      header: '보낸 물건값',
      align: 'right',
      width: 120,
      render: (r) => <Num value={r.sales} />,
    },
    money('fixed', '트럭비', TERM.trunkFixed.help),
    money('regional', '간선업체 운송비', TERM.trunkRegional.help),
    {
      key: 'total',
      header: '간선비',
      align: 'right',
      width: 110,
      render: (r) => <Num value={r.fixed + r.regional} strong />,
    },
    {
      key: 'rate',
      header: '물건값 대비',
      align: 'right',
      width: 90,
      render: (r) => rate(r.fixed + r.regional, r.sales),
    },
  ];

  return (
    <Card padded={false}>
      <div className="flex flex-col gap-3 px-5 pt-4 pb-3">
        <CardHeader
          title={
            <TermLabel
              label={`${brand !== 'all' ? `${brand} ` : ''}간선비 (12월)`}
              help={TERM.trunk.help}
            />
          }
          count={
            <Chip className="chip-teal">
              {days.length}일 · {stores.length}곳
            </Chip>
          }
          subtitle={
            picked && !days.length
              ? `${who}은 12월에 간선으로 받은 주문이 없습니다.`
              : `${picked ? `${who}으로 ` : ''}간선으로 보낸 물건값 ${won(total.sales)}원에 간선비 ${won(sum)}원이 들었습니다(물건값의 ${rate(sum, total.sales)}). 장한 · 장한 야채 상품만 셉니다.`
          }
        />
        <div className="flex flex-wrap gap-2">
          <Step
            no={1}
            title={`이번 달 트럭비 ${won(month.fixed)}원`}
            body={`장한 창고 → 대구센터 트럭이 ${month.trips}번 갔고, 1번에 ${won(TRUNK_TRIP_COST)}원입니다.`}
          />
          <Step
            no={2}
            title={`물건값의 ${w1(truck)}`}
            body={`트럭비 ${won(month.fixed)}원을 전체 간선 물건값 ${won(month.sales)}원으로 나눴습니다. 어느 브랜드 · 매장이든 같은 비율입니다.`}
          />
          <Step
            no={3}
            title="간선업체 몫 더하기"
            body={`대구센터 → 매장은 간선업체가 배송하고, 물건값의 경기 · 강릉 ${w1(GG)} · 경북 ${w1(GB)}를 가져갑니다. 제주는 파레트당 금액이라 아직 미정입니다.`}
          />
        </div>
        <p className="t-body-13 text-fg-strong">
          정리하면, 간선비는 간선으로 보낸 물건값의 경기 · 강릉 매장 <b>{w1(truck + GG)}</b> · 경북
          매장 <b>{w1(truck + GB)}</b> 입니다. 예) 경기 매장에 100만 원어치 보내면{' '}
          {won(Math.round((truck + GG) * 10) * 1000)}원
        </p>
        <p className="t-caption-12 text-fg-muted">
          {picked ? `${who} 몫 ` : ''}트럭비 {won(total.fixed)}원 + 간선업체 운송비{' '}
          {won(total.regional)}원. 이 중 위 합계에 들어간 간선비는 {won(t30.deductions.trunk)}
          원입니다(매입가가 없는 상품 등 합계에서 뺀 상품 몫은 빠집니다).
          {pending.length > 0 &&
            ` 제주 매장 ${pending.length}곳(보낸 물건값 ${won(pendingSales)}원)은 간선업체 금액(파레트당)을 아직 몰라 트럭비만 넣었습니다 — 「간선비 미정」.`}
        </p>
        <Segmented
          size="sm"
          value={view}
          onChange={(v) => setView(v as 'day' | 'store')}
          aria-label="간선비 보기"
          items={[
            { value: 'day', label: '날짜별' },
            { value: 'store', label: '매장별' },
          ]}
        />
      </div>
      {view === 'day' ? (
        <DataTable
          columns={dayCols}
          rows={days}
          rowKey={(r) => r.date}
          dense
          stickyHeader
          maxHeight={360}
          className="rounded-none border-x-0 border-b-0"
        />
      ) : (
        <DataTable
          columns={storeCols}
          rows={stores}
          rowKey={(r) => String(r.id)}
          dense
          stickyHeader
          maxHeight={360}
          className="rounded-none border-x-0 border-b-0"
        />
      )}
    </Card>
  );
}
