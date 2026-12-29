// ② 가격 · 물류수수료 · 장려금 — 표(폰은 카드) 안에서 바로 고치고, 체크한 상품만 표 위 한 줄에서 바꾼다
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Info, Pencil } from 'lucide-react';
import {
  Card,
  CardHeader,
  Chip,
  DerivedAmount,
  EditGrid,
  IssueList,
  Num,
  SearchInput,
  Segmented,
  Toolbar,
  Tooltip,
  type GridColumn,
  type GridGroup,
  type IssueItem,
} from '@foodcook/ui';
import { useIsMobile, useSelection } from '@foodcook/ui/hooks';
import {
  FEE_KIND,
  HELP,
  L,
  PRICE_MODE,
  PRICE_MODE_ORDER,
  PRODUCT_TYPE,
  priceModeHint,
  COST_TERM,
  JANGSUNG_SPLIT,
  RULE_DIFF,
  LINE_TAG_STYLE,
} from '../config/labels';
import {
  jangsungPbSplit,
  lineRuleTags,
  type BrandRuleSummary,
} from '@/settlement-guide/libs/brand-rules';
import { optionExample, pricePreview } from '../libs/price-preview';
import { isBackMargin, priceDefaultOf } from '../libs/calc';
import BackMarginBadge from './BackMarginBadge';
import CostOverrideDialog from './CostOverrideDialog';
import FeeEditDialog, { type FeeEditTarget } from './FeeEditDialog';
import { feeCellAttrs, focusFeeCell, neighborFeeCell, type NavDir } from './fee-cell-nav';
import { describeFee, describePrice, describePriceDefault } from '../libs/diff';
import { feeDefaultsFromRules, lineFeesFromRules } from '../libs/brand-defaults';
import type {
  FeeKind,
  FeeMode,
  FeeSetting,
  PriceMode,
  QuoteCalc,
  QuoteDraft,
  QuoteLine,
} from '../types';
import { stockOf } from '../api/mock-api';
import BulkEditBar, { type BulkChange, type BulkScope } from './BulkEditBar';

export type PriceFilter = 'all' | 'issues' | 'backmargin' | 'requested';

interface Props {
  draft: QuoteDraft;
  base?: QuoteDraft;
  calc: QuoteCalc;
  readOnly: boolean;
  comments?: Record<string, string>;
  filter: PriceFilter;
  onFilter: (f: PriceFilter) => void;
  onChange: (id: number, patch: Partial<QuoteLine>) => void;
  onFees: (target: { lines: number[]; extras: number[] }, kind: FeeKind, s: FeeSetting) => void;
  onPriceModes: (ids: number[], mode: PriceMode, value: number | null) => void;
  /** 결재함에서 넘어온 상품 — 표의 그 행으로 이동해 깜빡인다(n 은 같은 상품 다시 누를 때용) */
  focusLine?: { id: number; n: number } | null;
  /** 이 브랜드 정산 규칙 — 줄 칩 · 정성 PB 나누기 열. 없으면(null) 둘 다 그리지 않는다 */
  rules?: BrandRuleSummary | null;
  /** 프랜차이즈 이름 — 직영점 견적서면 물류수수료 규칙을 빼고 비교한다 */
  franchise?: string;
}

/** 머리글 — 툴팁 설명 + (선택) 이름 옆 작은 뜻풀이 */
const head = (label: string, help?: string, sub?: string) => {
  const text = sub ? (
    <span className="inline-flex flex-col items-end leading-tight">
      {label}
      <span className="t-caption-12 text-fg-muted font-normal">{sub}</span>
    </span>
  ) : (
    label
  );
  return help ? (
    <Tooltip content={help}>
      <span tabIndex={0} className="underline decoration-dotted underline-offset-4">
        {text}
      </span>
    </Tooltip>
  ) : (
    text
  );
};

/** 상품 구분(기본 · 범용 · 전용) — 직원1 데이터에서 QuoteLine.productType 으로 온다. 없으면 뱃지를 그리지 않는다 */
const productTypeOf = (l: QuoteLine) => l.productType;

/** 표 높이 — 화면 높이에 맞춰 늘린다(위 고정 머리 · 합계 줄 몫을 뺀다) */
function useGridHeight(mobile: boolean) {
  const [vh, setVh] = useState(() => window.innerHeight);
  useEffect(() => {
    const on = () => setVh(window.innerHeight);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return mobile ? 480 : Math.min(1100, Math.max(480, vh - 190));
}

const ARROW_DIR: Record<string, NavDir> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
};

export default function PriceStep({
  draft,
  base,
  calc,
  readOnly,
  comments = {},
  filter,
  onFilter,
  onChange,
  onFees,
  onPriceModes,
  focusLine,
  rules = null,
  franchise = '',
}: Props) {
  const pbMargin = rules?.jangsung?.pbMargin ?? null;
  const mobile = useIsMobile();
  const gridHeight = useGridHeight(mobile);
  const pd = priceDefaultOf(draft);
  /** 지금 ERP 견적서 — 수수료가 견적가 안에 들어 있어 최종 견적가 = 견적가 */
  const included = !!draft.settings.feesIncluded;
  /** 물류수수료 · 본사 장려금이 백과사전 규칙과 다른 칸 — "본사 장려금: 규칙 건당 1,000원 · 지금 3%" */
  const ruleDefaults = useMemo(() => feeDefaultsFromRules(rules), [rules]);
  const ruleDiff = (l: QuoteLine): string[] => {
    if (!rules) return [];
    const want = lineFeesFromRules(rules, franchise, l.productId, l.productType);
    const eff = (f: FeeSetting, d: Record<FeeKind, FeeSetting>, k: FeeKind) =>
      f.mode === 'inherit' ? d[k] : f;
    const same = (a: FeeSetting, b: FeeSetting) =>
      (a.mode === 'none' && b.mode === 'none') || (a.mode === b.mode && a.value === b.value);
    return (['logistics', 'incentive'] as FeeKind[]).flatMap((k) => {
      const want1 = eff(want[k], ruleDefaults, k);
      const now = eff(l[k], draft.feeDefaults, k);
      return same(want1, now)
        ? []
        : [RULE_DIFF.item(FEE_KIND[k], describeFee(want1), describeFee(now))];
    });
  };
  const [keyword, setKeyword] = useState('');
  const [flash, setFlash] = useState<string | null>(null);
  /** 정산가 지정하기 대화상자를 연 줄 id */
  const [costEdit, setCostEdit] = useState<number | null>(null);
  const [feeEdit, setFeeEdit] = useState<FeeEditTarget | null>(null);
  const closeFeeEdit = useCallback(() => setFeeEdit(null), []);
  const tableRef = useRef<HTMLDivElement>(null);
  // 결재함 → 견적서: 표가 보이게 내리고 그 행으로 이동
  useEffect(() => {
    if (!focusLine) return;
    const t = requestAnimationFrame(() => {
      setKeyword('');
      setFlash(String(focusLine.id));
      tableRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    return () => cancelAnimationFrame(t);
  }, [focusLine]);
  /** 머리글을 눌러 정렬 — "key" 오름차순 · "-key" 내림차순 · "" 원래 순서 */
  const [sort, setSort] = useState('');
  const sel = useSelection();
  const baseOf = (id: number) => base?.lines.find((l) => l.id === id);

  const visible = draft.lines.filter((l) => l.mode !== 'hidden' || filter === 'all');
  const counts = {
    all: draft.lines.length,
    issues: draft.lines.filter((l) => calc.lines[l.id]?.issues.some((i) => i.kind === 'quote'))
      .length,
    backmargin: draft.lines.filter(isBackMargin).length,
    requested: draft.lines.filter((l) => comments[l.id] !== undefined).length,
  };
  const rows = visible.filter((l) => {
    if (keyword && !l.name.includes(keyword.trim())) return false;
    if (filter === 'issues') return calc.lines[l.id]?.issues.some((i) => i.kind === 'quote');
    if (filter === 'backmargin') return isBackMargin(l);
    if (filter === 'requested') return comments[l.id] !== undefined;
    return true;
  });
  if (sort) {
    const desc = sort.startsWith('-');
    const key = desc ? sort.slice(1) : sort;
    const val = (l: QuoteLine): number | string | null => {
      const r = calc.lines[l.id];
      switch (key) {
        case 'name':
          return l.name;
        case 'stock':
          return stockOf(l.productId);
        case 'listPrice':
          return l.listPrice;
        case 'purchase':
          return l.purchase || null;
        case 'invoice':
          return l.invoicePurchase;
        case 'mode':
          return PRICE_MODE_ORDER.indexOf(l.mode);
        case 'value':
          return l.value;
        case 'logistics':
        case 'incentive':
          return r?.[key]?.amount ?? null;
        case 'price':
          return r?.price ?? null;
        case 'margin':
          return r?.marginRate ?? null;
        case 'final':
          return r?.final ?? null;
        case 'check':
          return r?.issues.filter((i) => i.kind === 'quote').length ?? 0;
        default:
          return null;
      }
    };
    rows.sort((a, b) => {
      const x = val(a);
      const y = val(b);
      if (x == null && y == null) return 0;
      if (x == null) return 1; // 빈 값은 늘 아래로
      if (y == null) return -1;
      const c = typeof x === 'string' ? x.localeCompare(String(y), 'ko') : x - (y as number);
      return desc ? -c : c;
    });
  }

  /** 정성 PB 나누기 — 견적가 = 매입 + 장한 몫 + 본사 정산. 견적가는 calc 결과라 마진율을 바꾸면 같이 바뀐다 */
  const splitColumn = (rate: number): GridColumn<QuoteLine> => ({
    key: 'split',
    header: head(JANGSUNG_SPLIT.column, JANGSUNG_SPLIT.columnHelp),
    group: 'price',
    width: 168,
    align: 'right',
    render: (l) => {
      const isPb = lineRuleTags(rules, l.productId, l.productType).some(
        (t) => t.kind === 'jangsung-pb',
      );
      const price = calc.lines[l.id]?.price ?? null;
      // 정산가 지정 상품은 본사에 보여 주는 매입가로 나눈다(types.ts CostOverrideDraft 주석과 같은 규칙)
      const settle = l.costOverride?.settle ?? null;
      const cost = settle ?? l.purchase;
      if (!isPb || l.mode === 'hidden' || price == null || !cost)
        return <span className="text-fg-muted">{JANGSUNG_SPLIT.none}</span>;
      // 0원 소스(부막 등) — 매장에 0원으로 팔고 본사가 장한에 수수료를 주는 별도 구조라 나눌 금액이 없다
      if (price <= 0)
        return (
          <Tooltip content={JANGSUNG_SPLIT.zeroHelp}>
            <span
              tabIndex={0}
              className="t-caption-12 text-fg-muted inline-flex max-w-full items-center gap-1 truncate"
            >
              {JANGSUNG_SPLIT.zero}
              <Info size={12} aria-hidden />
            </span>
          </Tooltip>
        );
      const sp = jangsungPbSplit(price, cost, rate);
      const margin = Math.round(((price - cost) / price) * 1000) / 10;
      const tip = [
        JANGSUNG_SPLIT.formula(price, sp.cost, sp.jangsung, rate, sp.hq),
        JANGSUNG_SPLIT.relation(margin, rate),
        settle != null ? JANGSUNG_SPLIT.settleCost : null,
        sp.hq < 0 ? JANGSUNG_SPLIT.loss : null,
      ]
        .filter(Boolean)
        .join(' · ');
      return (
        <Tooltip content={tip}>
          <span
            tabIndex={0}
            className="inline-flex max-w-full min-w-0 flex-col items-end overflow-hidden leading-tight"
          >
            <span
              className={`t-body-13 max-w-full truncate ${sp.hq < 0 ? 'text-fg-danger font-semibold' : 'text-fg-strong'}`}
            >
              {JANGSUNG_SPLIT.short(sp.jangsung, sp.hq)}
            </span>
            <span className="t-caption-12 text-fg-muted inline-flex max-w-full items-center gap-1 truncate">
              {JANGSUNG_SPLIT.relationShort(margin, rate)}
              <Info size={12} aria-hidden />
            </span>
          </span>
        </Tooltip>
      );
    },
  });

  const groups: GridGroup[] = [
    { key: 'product', header: '상품', sticky: 'left' },
    { key: 'cost', header: '기본가 · 매입가', tone: 'readonly' },
    {
      key: 'price',
      header: head(
        '견적가 정하기',
        readOnly ? '지금은 읽기 전용입니다.' : '주황색 칸을 눌러 바로 고칩니다.',
      ),
      badge: readOnly ? '읽기 전용' : undefined,
      tone: readOnly ? 'readonly' : 'active',
    },
    {
      key: 'fee',
      header: head(
        included ? L.feesIncludedGroup : '+ 수수료 붙이기',
        readOnly
          ? undefined
          : '칸을 누르면 그 상품만 바꿉니다. 여러 상품은 체크한 뒤 표 위 줄에서 한 번에 바꿉니다. 회색 "기본"은 견적서 기본값을 따르는 중입니다.',
      ),
      tone: 'active',
    },
    { key: 'result', header: '= 결과', tone: 'readonly', sticky: 'right' },
  ];

  const columns: GridColumn<QuoteLine>[] = [
    {
      key: 'name',
      sortable: true,
      header: '상품',
      group: 'product',
      width: 176,
      minWidth: 160,
      grow: true,
      render: (l) => (
        <div className="flex min-w-0 flex-col items-start">
          <span className="t-body-13 text-fg-strong flex max-w-full items-center gap-1 font-semibold">
            <span className="truncate" title={l.name}>
              {l.name}
            </span>
            {isBackMargin(l) && (
              <BackMarginBadge
                tip={
                  <>
                    백마진 상품 · 계산서 매입가 {l.invoicePurchase!.toLocaleString('ko-KR')}원 /
                    실제 매입가 {l.purchase ? `${l.purchase.toLocaleString('ko-KR')}원` : '없음'}
                    {l.invoiceMemo ? ` · ${l.invoiceMemo}` : ''}
                  </>
                }
              />
            )}
            {l.costOverride && (
              <Tooltip
                content={`${l.costOverride.exclusive ? '전용상품(본사 정산) · ' : ''}${l.costOverride.memo} 눌러서 실제 원가 · 본사에 보여 주는 매입가를 봅니다.`}
              >
                <button
                  type="button"
                  className="shrink-0 rounded-full"
                  onClick={(e) => {
                    e.stopPropagation();
                    setCostEdit(l.id);
                  }}
                >
                  <Chip className="chip-violet">{COST_TERM.badge}</Chip>
                </button>
              </Tooltip>
            )}
            {comments[l.id] !== undefined && (
              <Tooltip content={`관리자: ${comments[l.id] || '수정 필요'}`}>
                <span tabIndex={0}>
                  <Chip tone="error">수정 요청</Chip>
                </span>
              </Tooltip>
            )}
            {l.mode === 'hidden' && <Chip tone="neutral">숨김</Chip>}
          </span>
          <span className="t-caption-12 text-fg-muted flex max-w-full items-center gap-1">
            {(() => {
              const pt = productTypeOf(l);
              if (!pt || pt === '기본') return null;
              const t = PRODUCT_TYPE[pt];
              return (
                <Chip tone={t.tone} className={t.className} title={t.help}>
                  {pt}
                </Chip>
              );
            })()}
            {/* 수수료 규칙은 물류수수료 · 본사 장려금 칸에 값으로 보이므로, 칸에 안 보이는 정성 PB/NB 분류만 뱃지로 */}
            {lineRuleTags(rules, l.productId, l.productType)
              .filter((t) => t.kind === 'jangsung-pb' || t.kind === 'jangsung-nb')
              .map((t) => {
                const st = LINE_TAG_STYLE[t.kind];
                return (
                  <Tooltip key={t.kind} content={t.help}>
                    <span tabIndex={0} className="inline-flex shrink-0">
                      <Chip tone={st.tone} variant={st.variant} className={st.className}>
                        {t.kind === 'jangsung-pb' ? 'PB' : 'NB'}
                      </Chip>
                    </span>
                  </Tooltip>
                );
              })}
            <span className="truncate">{l.category}</span>
          </span>
        </div>
      ),
    },
    {
      key: 'stock',
      sortable: true,
      header: '재고',
      group: 'product',
      width: 56,
      align: 'right',
      render: (l) => {
        const n = stockOf(l.productId);
        return n == null ? (
          <span className="text-fg-muted">–</span>
        ) : (
          <span className={n <= 0 ? 'text-fg-danger font-semibold' : undefined}>
            <Num value={n} />
          </span>
        );
      },
    },
    {
      key: 'listPrice',
      sortable: true,
      header: head(L.listPrice, HELP.listPrice),
      group: 'cost',
      width: 84,
      align: 'right',
      render: (l) => <Num value={l.listPrice} />,
    },
    {
      key: 'purchase',
      sortable: true,
      header: head(L.purchase, HELP.purchase),
      group: 'cost',
      width: 84,
      align: 'right',
      render: (l) =>
        l.purchase ? <Num value={l.purchase} /> : <span className="text-fg-muted">없음</span>,
    },
    {
      key: 'invoice',
      sortable: true,
      header: head(L.invoicePurchase, HELP.invoicePurchase),
      group: 'cost',
      width: 96,
      align: 'right',
      editor: {
        type: 'number',
        value: (l) => l.invoicePurchase,
        unit: () => '원',
        min: 0,
        inheritedHint: (l) => (l.invoicePurchase == null ? '같음' : undefined),
      },
    },
    {
      key: 'mode',
      sortable: true,
      header: head(
        '가격 설정',
        '견적가를 어떻게 정할지 고릅니다. 드롭다운을 열면 각 방식의 뜻이 이 상품 숫자로 보입니다.',
      ),
      group: 'price',
      width: 128,
      editor: {
        type: 'select',
        value: (l) => l.mode,
        // 기존 이름으로 고르고, 오른쪽 설명에 쉬운 말 · 이 상품 숫자로 쓴 뜻
        options: (l) => {
          const won = (v: number) => `${v.toLocaleString('ko-KR')}원`;
          const help: Record<PriceMode, string> = {
            inherit: `위 견적서 기본값(${describePriceDefault(pd)})을 따릅니다`,
            fixed_price: PRICE_MODE.fixed_price.help,
            fixed_discount: optionExample(l, 'fixed_discount') ?? PRICE_MODE.fixed_discount.help,
            fixed_margin: l.purchase
              ? (optionExample(l, 'fixed_margin') ?? PRICE_MODE.fixed_margin.help)
              : '매입가가 없어 쓸 수 없습니다',
            no_discount: `기본가 ${won(l.listPrice)} 그대로 팝니다`,
            hidden: PRICE_MODE.hidden.help,
          };
          return PRICE_MODE_ORDER.map((m) => ({
            value: m,
            label: PRICE_MODE[m].label,
            hint: priceModeHint(m, help[m]),
            disabled: m === 'fixed_margin' && !l.purchase,
          }));
        },
      },
    },
    {
      key: 'value',
      sortable: true,
      header: '값',
      group: 'price',
      width: 84,
      align: 'right',
      editor: {
        type: 'number',
        value: (l) => l.value,
        unit: (l) => (l.mode === 'inherit' ? null : PRICE_MODE[l.mode].unit),
        inheritedHint: (l) =>
          l.mode === 'inherit' ? `기본 ${describePriceDefault(pd)}` : undefined,
        min: (l) => (l.mode === 'fixed_discount' ? -50 : l.mode === 'fixed_price' ? 0 : undefined),
        max: (l) =>
          l.mode === 'fixed_discount' ? 50 : l.mode === 'fixed_margin' ? 100 : undefined,
        maxExclusive: (l) => l.mode !== 'fixed_price',
        error: (l) =>
          calc.lines[l.id]?.issues.find((i) => i.kind === 'quote' && i.level === 'error')?.text,
      },
      editable: (l) => l.mode !== 'inherit' && PRICE_MODE[l.mode].unit != null,
    },
    {
      key: 'price',
      sortable: true,
      header: head(L.price, HELP.price, '상품값'),
      group: 'price',
      width: 88,
      align: 'right',
      render: (l) => {
        const r = calc.lines[l.id];
        if (l.mode === 'hidden') return <span className="t-caption-12 text-fg-muted">빠짐</span>;
        // 마진율 · 할인율 줄은 계산식을 툴팁으로 — "매입 17,200원 ÷ (1 − 8%) = 18,700원 · …"
        return (
          <DerivedAmount
            value={r?.price ?? null}
            excluded={r?.hasError}
            emphasis
            formula={pricePreview(l, pd) ?? undefined}
          />
        );
      },
    },
    {
      key: 'margin',
      sortable: true,
      header: head(L.margin, HELP.margin),
      group: 'price',
      width: 68,
      align: 'right',
      render: (l) => {
        const m = calc.lines[l.id]?.marginRate;
        return m == null ? (
          <span className="text-fg-muted">–</span>
        ) : (
          <span className={m < 0 ? 'text-fg-danger font-semibold' : undefined}>
            <Num value={m} unit="%" digits={1} />
          </span>
        );
      },
    },
    ...(pbMargin != null ? [splitColumn(pbMargin)] : []),
    ...(['logistics', 'incentive'] as FeeKind[]).map(
      (kind): GridColumn<QuoteLine> => ({
        key: kind,
        sortable: true,
        header: head(
          included ? FEE_KIND[kind] : `+ ${FEE_KIND[kind]}`,
          included ? `${HELP[kind]} ${L.feesIncludedHelp}` : HELP[kind],
        ),
        group: 'fee',
        width: 104,
        align: 'right',
        cellTone: (l) => (l.mode === 'hidden' ? undefined : 'active'),
        render: (l) => {
          const f = calc.lines[l.id]?.[kind];
          if (l.mode === 'hidden') return <span className="text-fg-muted">–</span>;
          const amount = (
            <DerivedAmount
              className="text-fg-brand-strong font-semibold"
              value={f?.amount ?? null}
              signed={!included}
              caption={
                f?.inherited ? `기본 ${describeFee(f.effective)}` : `따로 ${describeFee(l[kind])}`
              }
              formula={f?.formula}
              excluded={calc.lines[l.id]?.hasError}
            />
          );
          if (readOnly) return amount;
          // 칸을 누르면 이 상품만 바꾸는 작은 창 — 여러 상품은 체크 후 표 위 줄에서
          return (
            <button
              type="button"
              {...feeCellAttrs(l.id, kind)}
              aria-label={`${l.name} ${FEE_KIND[kind]} 바꾸기`}
              aria-keyshortcuts="Enter ArrowUp ArrowDown ArrowLeft ArrowRight"
              // scroll-mt-16: 키보드로 옮겨 갈 때 표 머리(고정)에 가리지 않게
              className="hover:bg-row-hover focus-visible:ring-line-brand group -mx-1 flex w-full scroll-mt-16 items-center justify-end gap-1 rounded-sm px-1 py-0.5 text-right focus-visible:ring-2 focus-visible:outline-none"
              onClick={(e) => {
                e.stopPropagation();
                const anchor = e.currentTarget;
                // 같은 칸을 다시 누르면 닫는다
                setFeeEdit((cur) =>
                  cur?.line.id === l.id && cur.kind === kind ? null : { line: l, kind, anchor },
                );
              }}
              // 칸에서: 화살표로 옆 칸 이동, 숫자를 치면 그 숫자로 바로 고치기 시작
              onKeyDown={(e) => {
                const dir = ARROW_DIR[e.key];
                if (dir) {
                  const next = neighborFeeCell(e.currentTarget, dir);
                  e.preventDefault();
                  if (next) focusFeeCell(next);
                  return;
                }
                // 막지 않는다 — 열린 값 칸에 포커스가 먼저 가서 친 글자가 그대로 들어간다
                if (/^[\d.]$/.test(e.key) && !e.metaKey && !e.ctrlKey && !e.altKey) {
                  setFeeEdit({ line: l, kind, anchor: e.currentTarget, typing: true });
                }
              }}
            >
              <Pencil
                size={12}
                aria-hidden
                className="text-fg-muted opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
              />
              {amount}
            </button>
          );
        },
      }),
    ),
    {
      key: 'final',
      sortable: true,
      header: head(
        `= ${L.final}`,
        included ? L.finalIncludedHelp : HELP.final,
        included ? '견적가 그대로' : '수수료 포함',
      ),
      group: 'result',
      width: 100,
      align: 'right',
      // 최종 견적가는 표의 결론 — 수수료 열(주황)과 구분되는 파란 칸
      className: 'bg-info-bg',
      render: (l) =>
        l.mode === 'hidden' ? (
          <span className="text-fg-muted">–</span>
        ) : (
          <DerivedAmount
            value={calc.lines[l.id]?.final ?? null}
            excluded={calc.lines[l.id]?.hasError}
            emphasis
          />
        ),
    },
    {
      key: 'check',
      sortable: true,
      header: '경고',
      group: 'result',
      width: 72,
      render: (l) => {
        const issues = calc.lines[l.id]?.issues.filter((i) => i.kind === 'quote') ?? [];
        const diff = ruleDiff(l);
        if (!issues.length && !diff.length) return null;
        return (
          <span className="flex flex-col items-start gap-0.5">
            {issues.length > 0 && (
              <Tooltip content={issues.map((i) => i.text).join(' · ')}>
                <span tabIndex={0} className="inline-flex">
                  <Chip tone="error" dot>
                    확인 필요
                  </Chip>
                </span>
              </Tooltip>
            )}
            {diff.length > 0 && (
              <Tooltip content={`${RULE_DIFF.help} ${diff.join(' · ')}`}>
                <span tabIndex={0} className="inline-flex">
                  <Chip tone="warning" dot>
                    {RULE_DIFF.label}
                  </Chip>
                </span>
              </Tooltip>
            )}
          </span>
        );
      },
    },
  ];

  /** 방식 바꾸기 — 금액 직접 입력은 지금 견적가로 채우고, 같은 방식이면 값을 둔다 */
  const changeMode = (l: QuoteLine, mode: PriceMode) => {
    const price = calc.lines[l.id]?.price ?? l.listPrice;
    onChange(l.id, {
      mode,
      value: mode === 'fixed_price' ? price : mode === l.mode ? l.value : null,
    });
  };

  const applyBulk = (scope: BulkScope, c: BulkChange) => {
    const ids = scope === 'selected' ? sel.list().map(Number) : rows.map((l) => l.id);
    if (c.target === 'price') onPriceModes(ids, c.mode as PriceMode, c.value);
    else onFees({ lines: ids, extras: [] }, c.target, { mode: c.mode as FeeMode, value: c.value });
    sel.clear();
  };

  const issues: IssueItem[] = useMemo(
    () =>
      draft.lines
        .flatMap((l) =>
          (calc.lines[l.id]?.issues ?? [])
            .filter((i) => i.kind === 'quote')
            .map((i, n) => ({
              id: `${l.id}-${n}`,
              level: i.level,
              kind: 'quote',
              kindLabel: '가격',
              title: l.name,
              text: i.text,
            })),
        )
        .sort((a, b) => (a.level === b.level ? 0 : a.level === 'error' ? -1 : 1)),
    [draft, calc],
  );

  return (
    <div className="flex flex-col gap-4">
      {/* 결재함에서 넘어오면 여기로 내린다(위 합계 카드에 가리지 않게 여백) */}
      <div ref={tableRef} className="-mb-4 scroll-mt-36" aria-hidden />
      <Card>
        <div className="flex flex-col gap-4">
          <CardHeader
            title="상품마다 견적가를 정합니다"
            subtitle={
              mobile
                ? '주황색 칸을 눌러 바로 고칩니다. 표는 옆으로 밀어서 봅니다.'
                : '주황색 칸을 눌러 바로 고칩니다. 여러 상품을 한 번에 바꾸려면 체크한 뒤 표 위 줄에서 적용합니다.'
            }
          />
          <Toolbar
            left={
              <Segmented<PriceFilter>
                size="sm"
                aria-label="보기"
                value={filter}
                onChange={onFilter}
                items={[
                  { value: 'all', label: `전체 ${counts.all}` },
                  { value: 'issues', label: `확인 필요 ${counts.issues}` },
                  { value: 'backmargin', label: `백마진 상품 ${counts.backmargin}` },
                  ...(counts.requested
                    ? [{ value: 'requested' as const, label: `수정 요청 ${counts.requested}` }]
                    : []),
                ]}
              />
            }
            right={
              mobile ? undefined : (
                <SearchInput
                  size="sm"
                  wrapClassName="w-56"
                  placeholder="상품 이름 찾기"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  onClear={() => setKeyword('')}
                />
              )
            }
          />
          {/* 폰: 스크롤해도 검색 · 선택 상품 바꾸기 줄이 화면 위(합계 줄 아래)에 붙어 있습니다 */}
          <div
            className={
              mobile
                ? 'bg-surface sticky top-11 z-10 -mx-1 flex flex-col gap-2 px-1 py-2'
                : 'contents'
            }
          >
            {mobile && (
              <SearchInput
                size="sm"
                wrapClassName="w-full"
                placeholder="상품 이름 찾기"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                onClear={() => setKeyword('')}
              />
            )}
            {!readOnly && (
              <BulkEditBar
                selectedCount={sel.count}
                visibleCount={rows.length}
                onApply={applyBulk}
                onClear={sel.clear}
              />
            )}
          </div>
          <EditGrid
            ariaLabel="상품 가격"
            columns={columns}
            groups={groups}
            rows={rows}
            sort={sort}
            onSortChange={setSort}
            rowKey={(l) => String(l.id)}
            rowHeight={48}
            height={gridHeight}
            readOnly={readOnly}
            selection={readOnly ? undefined : sel}
            flashKey={flash}
            scrollToKey={flash}
            rowTone={(l) => {
              const is = calc.lines[l.id]?.issues.filter((i) => i.kind === 'quote') ?? [];
              return is.some((i) => i.level === 'error') ? 'error' : is.length ? 'warn' : undefined;
            }}
            isDirty={(l, k) => {
              const b = baseOf(l.id);
              if (!b) return false;
              if (k === 'mode') return b.mode !== l.mode;
              if (k === 'value') return b.value !== l.value;
              if (k === 'invoice') return b.invoicePurchase !== l.invoicePurchase;
              return false;
            }}
            dirtyHint={(l) => {
              const b = baseOf(l.id);
              return b
                ? `저장 전 · 지금 적용 중: ${describePrice(b, priceDefaultOf(base!))}`
                : undefined;
            }}
            onCommit={(l, key, v) => {
              if (key === 'mode') changeMode(l, v as PriceMode);
              else if (key === 'value') onChange(l.id, { value: v as number | null });
              else if (key === 'invoice') onChange(l.id, { invoicePurchase: v as number | null });
            }}
            empty={{ kind: 'noresult', title: '조건에 맞는 상품이 없습니다' }}
          />
        </div>
      </Card>

      <CostOverrideDialog
        line={draft.lines.find((l) => l.id === costEdit) ?? null}
        readOnly={readOnly}
        onClose={() => setCostEdit(null)}
        onApply={onChange}
      />
      <FeeEditDialog
        target={feeEdit}
        draft={draft}
        onClose={closeFeeEdit}
        onApply={(id, kind, st) => onFees({ lines: [id], extras: [] }, kind, st)}
      />
      <Card>
        <CardHeader
          title="확인할 것"
          count={issues.length}
          subtitle="누르면 표에서 그 상품으로 이동합니다. 빨간 것은 고쳐야 결재 요청을 할 수 있습니다."
        />
        <IssueList
          items={issues}
          maxHeight={280}
          empty="확인할 것이 없습니다"
          onSelect={(it) => {
            const id = Number(it.id.split('-')[0]);
            if (!rows.some((l) => l.id === id)) {
              onFilter('all');
              setKeyword('');
            }
            setFlash(null);
            requestAnimationFrame(() => setFlash(String(id)));
          }}
        />
      </Card>
    </div>
  );
}
