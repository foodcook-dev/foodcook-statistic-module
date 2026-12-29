// 간선비 요약 — 한 달 트럭비 % + 간선업체 % (3단계 그림) · 날짜별 · 매장별
// 매장 이름은 orders.json(git 에 올리지 않는 실데이터)이 있을 때만 보이고, 없으면 "매장 #id"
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
  TRUNK_STORE_REGION,
  TRUNK_TRIP_COST,
  trunkRate,
} from '@/settlement-guide/config/trunk';
import { pct, truckRate, won } from '@/settlement-guide/libs/pb-calc';
import { TERM } from '../config/labels';
import { useOrders } from '../hooks/useOrders';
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

export default function TrunkSummary({ meta, t30 }: { meta: MarginMeta; t30: Totals }) {
  const [view, setView] = useState<'day' | 'store'>('day');
  const orders = useOrders();

  const names = useMemo(() => {
    const m = new Map<number, string>();
    if (orders.status !== 'ready') return m;
    for (const list of Object.values(orders.data.orders))
      for (const o of list) if (o.storeId != null) m.set(o.storeId, o.storeName);
    return m;
  }, [orders]);

  const { days, stores, total, truck } = useMemo(() => {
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
      const entries = Object.entries(d.sales).map(([id, v]) => [Number(id), v] as const);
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
    const total = {
      sales: monthSales,
      fixed: TRUNK_TRIP_COST * meta.trunk.days.length,
      regional: days.reduce((a, d) => a + d.regional, 0),
    };
    return { days, stores, total, truck };
  }, [meta]);

  const sum = total.fixed + total.regional;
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
          main={names.get(r.id) ?? `매장 #${r.id}`}
          sub={TRUNK_REGIONS[TRUNK_STORE_REGION[r.id] ?? 'gyeonggi'].label}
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
          title={<TermLabel label="간선비 (12월)" help={TERM.trunk.help} />}
          count={
            <Chip className="chip-teal">
              {days.length}일 · {stores.length}곳
            </Chip>
          }
          subtitle={`간선으로 보낸 물건값 ${won(total.sales)}원에 간선비 ${won(sum)}원이 들었습니다(물건값의 ${rate(sum, total.sales)}). 장한 · 장한 야채 상품만 셉니다.`}
        />
        <div className="flex flex-wrap gap-2">
          <Step
            no={1}
            title={`이번 달 트럭비 ${won(total.fixed)}원`}
            body={`장한 창고 → 대구센터 트럭이 ${days.length}번 갔고, 1번에 ${won(TRUNK_TRIP_COST)}원입니다.`}
          />
          <Step
            no={2}
            title={`물건값의 ${w1(truck)}`}
            body={`트럭비 ${won(total.fixed)}원을 간선으로 보낸 물건값 ${won(total.sales)}원으로 나눴습니다. 어느 매장이든 같은 비율입니다.`}
          />
          <Step
            no={3}
            title="간선업체 몫 더하기"
            body={`대구센터 → 매장은 간선업체가 배송하고, 물건값의 경기 ${w1(GG)} · 경북 ${w1(GB)}를 가져갑니다.`}
          />
        </div>
        <p className="t-body-13 text-fg-strong">
          정리하면, 간선비는 간선으로 보낸 물건값의 경기 매장 <b>{w1(truck + GG)}</b> · 경북 매장{' '}
          <b>{w1(truck + GB)}</b> 입니다. 예) 경기 매장에 100만 원어치 보내면{' '}
          {won(Math.round((truck + GG) * 10) * 1000)}원
        </p>
        <p className="t-caption-12 text-fg-muted">
          트럭비 {won(total.fixed)}원 + 간선업체 운송비 {won(total.regional)}원. 이 중 위 합계에
          들어간 간선비는 {won(t30.deductions.trunk)}원입니다(매입가가 없는 상품 등 합계에서 뺀 상품
          몫은 빠집니다). 제주 매장 간선은 이번 기간에 없습니다.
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
