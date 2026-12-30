// 확인 필요 — SCM 매입가 요청 · 손해 판매 · 별도 규칙 · 장한 외 판매
import { useMemo } from 'react';
import { Card, CardHeader, Cell2, Chip, DataTable, Num, type Column } from '@foodcook/ui';
import { won } from '@/settlement-guide/libs/pb-calc';
import { FLAG } from '../config/labels';
import BundleName from './BundleName';
import { toView, type MarginResult, type ViewRow } from '../hooks/useMarginData';
import type { MarginRow } from '../types';

/** 확인 목록 한 줄 → 상품 상세(드로어). 여러 브랜드에서 팔린 상품이면 브랜드를 모두 적는다 */
function viewOf(r: CheckRow, list: string): ViewRow {
  return { ...toView(r.rows, `check|${list}|${r.key}`), brand: r.brands.join(' · ') };
}

/** 상품 하나로 묶은 확인 목록 한 줄 */
interface CheckRow {
  key: string;
  productId: number;
  name: string;
  brands: string[];
  partner: string;
  q30: number;
  net30: number;
  unitMargin: number | null;
  margin30: number | null;
  rows: MarginRow[];
}

function byProduct(rows: MarginRow[]): CheckRow[] {
  const m = new Map<number, MarginRow[]>();
  for (const r of rows) m.set(r.productId, [...(m.get(r.productId) ?? []), r]);
  return [...m].map(([pid, rs]) => {
    const main = [...rs].sort((a, b) => b.q30 - a.q30)[0];
    const margins = rs.map((r) => r.p30.margin);
    return {
      key: String(pid),
      productId: pid,
      name: main.name,
      brands: [...new Set(rs.map((r) => r.brand))],
      partner: main.partnerName ?? '–',
      q30: rs.reduce((a, r) => a + r.q30, 0),
      net30: rs.reduce((a, r) => a + r.p30.net, 0),
      unitMargin: main.unit.margin,
      margin30: margins.some((v) => v == null)
        ? null
        : margins.reduce<number>((a, v) => a + (v ?? 0), 0),
      rows: rs,
    };
  });
}

const base: Column<CheckRow>[] = [
  {
    key: 'name',
    header: '상품',
    minWidth: 260,
    sticky: 'left',
    render: (r) => (
      <Cell2
        main={<BundleName name={r.name} bundle={r.rows.some((x) => x.bundle)} />}
        sub={`#${r.productId} · ${r.brands.join(' · ')}`}
      />
    ),
  },
  {
    key: 'partner',
    header: '파트너사',
    minWidth: 130,
    lowPriority: true,
    render: (r) => r.partner,
  },
  {
    key: 'q30',
    header: '12월 수량',
    align: 'right',
    width: 90,
    render: (r) => <Num value={r.q30} />,
  },
  {
    key: 'net30',
    header: '12월 순매출',
    align: 'right',
    width: 120,
    render: (r) => <Num value={r.net30} />,
  },
];
const lossCols: Column<CheckRow>[] = [
  ...base,
  {
    key: 'unit',
    header: '1개당 마진',
    align: 'right',
    width: 110,
    render: (r) => <Num value={r.unitMargin} />,
  },
  {
    key: 'm30',
    header: '12월 순마진',
    align: 'right',
    width: 120,
    render: (r) => <Num value={r.margin30} strong />,
  },
];

function Block({
  id,
  title,
  subtitle,
  rows,
  columns,
  tone,
  inTotal,
  maxHeight,
  onOpen,
  selectedKey,
}: {
  /** 목록 이름 — 같은 상품이 두 목록에 있어도 연 목록에만 선택 표시 */
  id: string;
  title: string;
  subtitle: string;
  rows: CheckRow[];
  columns: Column<CheckRow>[];
  tone: 'error' | 'warning' | 'neutral';
  /** 마진 합계에 들어가는 목록인지 */
  inTotal: boolean;
  maxHeight: number;
  /** 행을 누르면 상품 상세를 연다 */
  onOpen?: (view: ViewRow) => void;
  selectedKey?: string;
}) {
  return (
    <Card padded={false}>
      <div className="px-5 pt-4">
        <CardHeader
          title={title}
          count={
            <span className="inline-flex items-center gap-1">
              <Chip tone={tone}>{rows.length}개 상품</Chip>
              <Chip
                tone={inTotal ? 'info' : 'neutral'}
                variant="outline"
                title={
                  inTotal
                    ? '마진을 계산할 수 있어 합계에 그대로 들어갑니다(마이너스로 더해짐).'
                    : '마진을 계산할 수 없거나 대상이 아니어서 합계에서 뺐습니다.'
                }
              >
                {inTotal ? '합계 포함' : '합계 제외'}
              </Chip>
            </span>
          }
          subtitle={subtitle}
        />
      </div>
      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(r) => r.key}
        onRowClick={onOpen && ((r) => onOpen(viewOf(r, id)))}
        selectedKey={
          selectedKey?.startsWith(`check|${id}|`)
            ? selectedKey.slice(`check|${id}|`.length)
            : undefined
        }
        maxHeight={maxHeight}
        dense
        stickyHeader
        empty={{ kind: 'nodata', title: '해당하는 상품이 없습니다' }}
        className="rounded-none border-x-0 border-b-0"
      />
    </Card>
  );
}

export default function CheckLists({
  check,
  maxHeight = 360,
  onOpen,
  selectedKey,
}: {
  check: MarginResult['check'];
  maxHeight?: number;
  /** 행을 누르면 품목별 마진과 같은 상품 상세를 연다 */
  onOpen?: (view: ViewRow) => void;
  /** 지금 열린 상품 상세 key — 선택 행 표시 */
  selectedKey?: string;
}) {
  const lists = useMemo(
    () => ({
      cost: byProduct(check.costMissing).sort((a, b) => b.net30 - a.net30),
      input: byProduct(check.costInput).sort((a, b) => b.net30 - a.net30),
      loss: byProduct(check.loss).sort((a, b) => (a.margin30 ?? 0) - (b.margin30 ?? 0)),
      special: byProduct(check.special).sort((a, b) => b.net30 - a.net30),
      non: byProduct(check.nonJanghan).sort((a, b) => b.net30 - a.net30),
    }),
    [check],
  );
  const nonNet = lists.non.reduce((a, r) => a + r.net30, 0);
  return (
    <div className="flex flex-col gap-4">
      {lists.input.length > 0 && (
        <Block
          id="input"
          inTotal={false}
          title="원가 입력 필요"
          subtitle={`${FLAG.cost_input.help} 예) 포클랜드오징어 — 원물 20kg 값 · 손질비 · 손질 후 나온 봉 수가 필요합니다.`}
          rows={lists.input}
          columns={base}
          tone="error"
          maxHeight={maxHeight}
          onOpen={onOpen}
          selectedKey={selectedKey}
        />
      )}
      <Block
        id="cost"
        inTotal={false}
        title="SCM 에 매입가 요청"
        subtitle={`${FLAG.cost_missing.help} 판매가 많은 순입니다.`}
        rows={lists.cost}
        columns={base}
        tone="error"
        maxHeight={maxHeight}
        onOpen={onOpen}
        selectedKey={selectedKey}
      />
      <Block
        id="loss"
        inTotal={true}
        title="손해 판매"
        subtitle="빠지는 돈과 매입가를 빼면 마이너스인 상품입니다. 손해가 큰 순입니다 — 판매가 조정 또는 매입가 오류를 확인해야 합니다. 상품을 누르면 계산 내역이 열립니다."
        rows={lists.loss}
        columns={lossCols}
        tone="error"
        maxHeight={maxHeight}
        onOpen={onOpen}
        selectedKey={selectedKey}
      />
      <Block
        id="special"
        inTotal={false}
        title="별도 규칙이 필요한 상품"
        subtitle="판매가 0원(부막 0원 소스 등) · 수국칼 유니폼처럼 일반 공식이 맞지 않아 합계에서 뺀 상품입니다."
        rows={lists.special}
        columns={base}
        tone="warning"
        maxHeight={maxHeight}
        onOpen={onOpen}
        selectedKey={selectedKey}
      />
      <Block
        id="non"
        inTotal={false}
        title="장한 외 파트너사 판매"
        subtitle={`싱싱 · 수랑 등 장한유통이 아닌 상품입니다. 12월 순매출 ${won(nonNet)}원을 합계에서 뺐습니다.`}
        rows={lists.non}
        columns={base}
        tone="neutral"
        maxHeight={maxHeight}
        onOpen={onOpen}
        selectedKey={selectedKey}
      />
    </div>
  );
}
