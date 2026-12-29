// 화면에 보이는 말을 한 곳에 모은다 — 용어를 바꾸고 싶으면 이 파일만 고친다
import type {
  ApprovalStatus,
  EstimateStatus,
  FeeKind,
  FeeMode,
  PriceMode,
  ProductType,
} from '../types';
import type { LineTagKind } from '@/settlement-guide/libs/brand-rules';

export const L = {
  listPrice: '기본가',
  purchase: '매입가',
  invoicePurchase: '계산서 매입가',
  price: '견적가',
  logistics: '물류수수료',
  incentive: '본사 장려금',
  final: '최종 견적가',
  feesIncludedGroup: '수수료(견적가에 포함)',
  feesIncludedHelp:
    '지금 견적서는 이 금액이 견적가 안에 이미 들어 있어 따로 더하지 않습니다(견적가에서 빠져 본사에 가는 돈).',
  finalIncludedHelp:
    '견적가 그대로입니다. 지금 견적서는 물류수수료 · 본사 장려금이 견적가(마진율) 안에 들어 있어 위에 더하지 않습니다. 예) 마진 12% + 본사 장려금 3% = 고정마진율 15%',
  monthlyQty: '한 달 예상 수량',
  margin: '마진',
  extra: '견적서 밖 주문 상품',
  loss: '손해 판매',
  needsFix: '입력 확인 필요',
  noSales: '최근 주문 없음',
  backMargin: '백마진',
  monthlySales: '한 달 예상 매출',
  monthlyBill: '한 달 예상 청구액',
} as const;

/** 용어 풀이 — 툴팁 한 줄 */
export const HELP: Record<string, string> = {
  listPrice: '앱에서 누구나 보는 판매가입니다',
  purchase: '우리가 실제로 사 오는 값입니다(백마진 반영)',
  invoicePurchase: '세금계산서에 찍히는 값입니다. 실제 매입가와 다를 때만 넣습니다',
  price:
    '상품값 — 가격 설정으로 정한 상품 한 개 값입니다. 물류수수료 · 장려금을 붙이기 전이고, 마진은 이 값으로 계산합니다',
  logistics: '견적가에 더하는 물류수수료입니다(개당)',
  incentive: '프랜차이즈 본사에 주는 돈입니다. 견적가에 더합니다(개당)',
  final:
    '수수료 포함 — 견적가 + 물류수수료 + 본사 장려금입니다. 한 달 청구액은 이 값으로 계산합니다',
  monthlyQty: '최근 90일 매장 주문으로 계산한 한 달 평균입니다',
  margin: '(견적가 − 매입가) ÷ 견적가',
  extra: '견적서에 없는데 매장이 주문한 상품입니다',
};

/** 정산가 지정하기 · 간선 — 툴팁은 "무엇인지 + 숫자 예시" */
export const COST_TERM = {
  badge: '정산가 지정',
  exclusive: {
    label: '전용상품(본사 정산)',
    help: 'ERP 에는 일반 상품이지만 실제로는 그 브랜드 전용으로 정산하는 상품입니다. 본사 지급액 = 판매금액 − 본사에 보여 주는 매입가 − 판매금액 × 장한 마진%',
  },
  settle: {
    label: '본사에 보여 주는 매입가',
    help: '본사 정산 때 쓰는 매입가입니다. 실제 매입가와 다를 수 있습니다. 예) 속리산김치는 실제 30,000원, 본사에는 36,000원 → 1개당 6,000원이 장한에 더 남습니다.',
  },
  actual: {
    label: '실제 원가',
    help: '마진은 이 값으로 계산합니다. 손질 · 가공을 맡기는 상품은 손질비까지 합칩니다.',
  },
  yield: {
    label: '손질비까지 합쳐 계산',
    help: '원물값과 손질비를 합쳐 나온 개수로 나눈 1개 값입니다. 예) 오징어 20kg 400,000원 + 손질비 100,000원 ÷ 50봉 = 1봉 10,000원 (예시 숫자)',
  },
  trunk: {
    label: '간선비',
    help: '멀리 있는 매장(경기 · 경북)으로 보낼 때 드는 운송비입니다. 12월 기준 간선으로 보낸 물건값의 경기 13.5% · 경북 11.8% 입니다. 예) 경기 매장에 100만 원어치 보내면 135,000원',
  },
} as const;

/** 가격 설정 — label 은 기존(관리자 화면) 이름, easy 는 쉬운 말, help 는 뜻 */
export const PRICE_MODE: Record<
  PriceMode,
  { label: string; short: string; easy: string; unit: '원' | '%' | null; help: string }
> = {
  inherit: {
    label: '기본값',
    short: '기본값',
    easy: '견적서 기본값 따르기',
    unit: null,
    help: '위 견적서 기본값을 따릅니다',
  },
  fixed_price: {
    label: '특별가격 고정',
    short: '특별가격',
    easy: '금액 직접 입력',
    unit: '원',
    help: '견적가를 원으로 직접 넣습니다',
  },
  fixed_discount: {
    label: '고정할인율',
    short: '할인율',
    easy: '기본가에서 % 할인',
    unit: '%',
    help: '견적가 = 기본가 × (1 − 할인율), 10원 올림입니다. 음수를 넣으면 기본가보다 비싸게 팝니다',
  },
  fixed_margin: {
    label: '고정마진율',
    short: '마진율',
    easy: '판매가 기준 % 남기기',
    unit: '%',
    help: '견적가의 %가 남도록 매입가에서 거꾸로 계산합니다. 견적가 = 매입가 ÷ (1 − 마진율), 10원 올림입니다(매입가 × (1 + 마진율)이 아닙니다)',
  },
  no_discount: {
    label: '할인 없음',
    short: '할인 없음',
    easy: '기본가 그대로',
    unit: null,
    help: '기본가로 팝니다',
  },
  hidden: {
    label: '숨김',
    short: '숨김',
    easy: '견적서에서 빼기',
    unit: null,
    help: '견적서와 합계에서 뺍니다',
  },
};

/** 고를 때 보이는 설명 — "쉬운 말 · 뜻" */
export const priceModeHint = (m: PriceMode, help = PRICE_MODE[m].help) =>
  `${PRICE_MODE[m].easy} · ${help}`;

export const PRICE_MODE_ORDER: PriceMode[] = [
  'inherit',
  'fixed_price',
  'fixed_discount',
  'fixed_margin',
  'no_discount',
  'hidden',
];

export const FEE_KIND: Record<FeeKind, string> = {
  logistics: L.logistics,
  incentive: L.incentive,
};

export const FEE_MODE: Record<FeeMode, string> = {
  inherit: '기본값 따르기',
  rate: '% 로 붙이기',
  amount: '개당 금액',
  none: '없음',
};

export const APPROVAL_STATUS: Record<
  ApprovalStatus | 'draft' | 'applied',
  { label: string; tone: 'neutral' | 'pending' | 'success' | 'error' | 'brand' }
> = {
  draft: { label: '작성 중', tone: 'brand' },
  pending: { label: '결재 대기', tone: 'pending' },
  approved: { label: '승인 · 적용됨', tone: 'success' },
  rejected: { label: '반려됨', tone: 'error' },
  applied: { label: '적용 중', tone: 'success' },
};

export const STEPS = ['견적서 고르기', '가격 · 물류수수료 · 장려금 정하기', '확인하고 결재 요청'];

export const SETTINGS_LABEL = {
  basis: { title: '물류수수료 % 기준', estimate: '견적가 기준', purchase: '매입가 기준' },
  rounding: { title: '원 단위 처리', ten: '10원 올림', one: '1원 단위' },
};

/** 견적서 상태 — 목록 탭 · 칩. 탭 순서는 이 객체 순서를 따른다 */
export const ESTIMATE_STATUS: Record<
  EstimateStatus,
  { label: string; tone: 'neutral' | 'pending' | 'success' | 'warning' | 'info'; help: string }
> = {
  '계약-적용중': {
    label: '적용 중',
    tone: 'success',
    help: '계약 기간 안이라 매장 주문에 쓰이고 있습니다',
  },
  '계약-시작전': {
    label: '시작 전',
    tone: 'info',
    help: '계약했지만 시작일이 아직 오지 않았습니다',
  },
  '견적중(미계약)': { label: '견적 중', tone: 'pending', help: '아직 계약하지 않은 견적서입니다' },
  '계약-종료일없음': {
    label: '종료일 없음',
    tone: 'warning',
    help: '계약했지만 종료일이 비어 있습니다. 종료일을 확인해야 합니다',
  },
  '계약-기간만료': { label: '기간 만료', tone: 'neutral', help: '계약 종료일이 지났습니다' },
  취소: { label: '취소', tone: 'neutral', help: '취소한 견적서입니다' },
};

/** 상품 구분 — 상품 줄 뱃지 · 목록의 상품 수 */
export const PRODUCT_TYPE: Record<
  ProductType,
  { className?: string; tone?: 'neutral' | 'info'; help: string }
> = {
  기본: { tone: 'neutral', help: 'NB(범용과 같게 봅니다) — 어느 매장이나 사는 일반 상품입니다' },
  범용: {
    tone: 'info',
    help: 'NB(범용) — 어느 매장이나 사는 일반 상품입니다',
  },
  전용: {
    className: 'chip-teal',
    help: 'PB(전용) — 이 프랜차이즈만 쓰는 상품입니다',
  },
};

/** 견적서 목록 머리글 풀이 — "무엇인지 + 숫자 예시" */
export const ESTIMATE_HELP = {
  lines:
    '견적서에 넣은 상품 수입니다. 아래 줄은 기본 · 범용 · 전용으로 나눈 수입니다. 예) 120 = 기본 80 · 범용 25 · 전용 15',
  avgDiscount:
    '상품마다 정한 할인율의 평균입니다. 예) 10% · 6% 두 상품이면 8.0%. 할인을 정한 상품이 없으면 – 로 보입니다',
  settings:
    '가격을 따로 정한 상품 수입니다. 예) 마진 3 · 할인 40 · 숨김 2 = 마진율로 정한 상품 3개, 할인율로 정한 상품 40개, 숨긴 상품 2개',
  stores: '이 견적서 가격으로 주문하는 매장 수입니다. 예) 12곳',
  period:
    '계약 시작일 ~ 종료일입니다. 아래 줄은 오늘 기준 남은 기간입니다. 예) 2026-12-04 ~ 2029-12-04 · 35개월 남음',
} as const;

/* ───────── 가격 설정 계산식 미리보기 — 숫자는 libs/calc.ts linePrice 결과를 그대로 넣는다 ───────── */

const won = (v: number) => `${Math.round(v).toLocaleString('ko-KR')}원`;

export const PRICE_PREVIEW = {
  /** 고정마진율 — "매입 17,200원 ÷ (1 − 8%) = 18,700원 · 판매가의 8%(1,500원)가 남습니다" */
  margin: (purchase: number, rate: number, price: number) =>
    `매입 ${won(purchase)} ÷ (1 − ${rate}%) = ${won(price)} · 판매가의 ${rate}%(${won(price - purchase)})가 남습니다`,
  /** 고정할인율 — "기본가 19,780원 × (1 − 5%) = 18,800원 · 기본가보다 980원 쌉니다" */
  discount: (listPrice: number, rate: number, price: number) => {
    const gap = listPrice - price;
    const op = rate < 0 ? `(1 + ${-rate}%)` : `(1 − ${rate}%)`;
    const head = `기본가 ${won(listPrice)} × ${op} = ${won(price)}`;
    if (gap > 0) return `${head} · 기본가보다 ${won(gap)} 쌉니다`;
    if (gap < 0) return `${head} · 기본가보다 ${won(-gap)} 비싸게 팝니다`;
    return `${head} · 기본가와 같습니다`;
  },
  rounding: '10원 단위는 올림합니다',
  noPurchase: '매입가가 없어서 마진율로 정할 수 없습니다',
  needValue: '값을 넣으면 계산식이 보입니다',
  /** 드롭다운 — 값을 넣기 전, 이 상품 숫자로 든 예시 */
  marginOption: (purchase: number, rate: number, price: number) =>
    `예) ${rate}%면 매입 ${won(purchase)} ÷ (1 − ${rate}%) = ${won(price)}`,
  discountOption: (listPrice: number, rate: number, price: number) =>
    `예) ${rate}%면 기본가 ${won(listPrice)} × ${rate < 0 ? `(1 + ${-rate}%)` : `(1 − ${rate}%)`} = ${won(price)}`,
} as const;

/* ───────── 이 브랜드 정산 규칙 — 말은 정산 백과사전(settlement-guide/config/labels.ts TERMS)과 맞춘다 ───────── */

export const BRAND_RULE = {
  title: '이 브랜드 정산 규칙',
  titleHelp:
    '정산 백과사전의 이 브랜드 규칙으로 견적서 기본값(본사 장려금 %)과 상품별 물류수수료 · 장려금을 채웠습니다. 예) 김치찜이최고야 → 본사 장려금 3%, 삼겹 1개 물류수수료 3,370원',
  none: '백과사전에 등록된 규칙이 없습니다',
  noneHelp:
    '정산 백과사전에 이 브랜드가 아직 없습니다. 규칙이 있다면 담당자에게 알려 주시기 바랍니다.',
  open: '펼치기',
  openExceptions: '예외 보기',
  close: '접기',
  guide: '정산 백과사전에서 자세히',
  appliedLabel: '견적서 기본값에 넣은 것',
  applied: {
    incentive: (r: number) => `본사 장려금 ${r}%`,
    nbRate: (r: number) => `본사 장려금(NB) ${r}%`,
    noIncentive: '본사 장려금 없음',
    logistics: (n: number) => `물류수수료 ${n}개 상품(가맹점만)`,
    logisticsDirect: '물류수수료 없음(직영점 견적서)',
    pb: (r: number) => `PB 장한 몫 ${r}%`,
  },
  exceptionCount: (n: number) => `상품별 예외 ${n}개`,
  exceptionIntro:
    '아래 상품은 견적서 기본값과 다르게 각 상품 줄에 넣었습니다. 견적서를 새로 만들거나 규칙이 바뀌면 다시 정합니다 — 규칙 원본은 정산 백과사전입니다.',
  notesTitle: '알아 둘 점',
  logistics: {
    title: '물류수수료',
    term: '장한유통이 PB(전용) 상품 매출의 일부를 프랜차이즈 본사에 돌려주는 돈입니다. 가맹점 주문에만 붙고 직영점 주문은 뺍니다. 예) 수국칼 매운김치분말 가맹점 1개 판매 → 133,600원',
    empty: '이 브랜드는 물류수수료가 없습니다',
    emptyJangsung:
      '이 브랜드는 물류수수료 대신 아래 「정성 브랜드 정산」으로 PB 상품 금액을 본사에 정산합니다',
    target: '대상 상품',
    where: '붙는 곳',
    items: '상품별 금액',
  },
  incentive: {
    title: '매출장려금',
    term: '식자재쿡이 NB(범용) 상품 매출의 일부를 프랜차이즈 본사에 돌려주는 돈입니다(견적서의 "본사 장려금"). 예) 기본요율 3% 브랜드가 한 달 NB 매출 1,000만 원 → 30만 원',
    empty: '이 브랜드는 매출장려금이 없습니다',
    emptyJangsung: '이 브랜드는 매출장려금 대신 아래 「정성 브랜드 정산」의 NB 요율로 지급합니다',
    baseRate: '기본요율',
    baseRateHelp:
      '프랜차이즈마다 정해진 매출장려금 %입니다. 전체 매출에 곱하되, 일부 품목은 뺍니다. 예) 현풍 닭칼국수 기본요율 3%',
    payDay: (d: number) => `매월 ${d}일 정산`,
    perUnit: '건당지급',
    perUnitHelp:
      '상품 한 개가 나갈 때마다 정해진 금액을 지급합니다. 이 상품은 기본요율에서 뺍니다. 예) 상상짬뽕 콩 식용유 1개 → 1,000원',
    ratePay: '요율지급',
    ratePayHelp:
      '기본요율과 다른 %를 따로 정해 둔 상품입니다. 예) 현풍 닭칼국수의 닭 상품은 3%가 아니라 2%',
    excluded: '매출제외',
    excludedHelp:
      '매출장려금을 아예 주지 않는 상품입니다. 보통 프랜차이즈 PB나 식자재쿡 PB입니다. 예) 식자재쿡 계란(대란) 30구',
    count: (n: number) => `${n}개`,
  },
  jangsung: {
    title: '정성 브랜드 정산',
    term: '정성유통에서 넘어온 브랜드는 장한유통이 PB · NB 상품을 모두 정산합니다. PB 상품은 장한이 판매가의 n%를 떼고, 매입가를 뺀 나머지를 본사에 정산합니다. 예) 안주일체 고기양념 23,300원 = 매입 13,980원 + 장한 몫 1,631원(7%) + 본사 정산 7,689원',
    empty: '정성 브랜드가 아닙니다',
    pbMargin: '장한 몫(PB)',
    pbMarginHelp: (r: number) =>
      `PB 상품 판매가의 ${r}%가 장한유통에 남고, 나머지(매입가 제외)는 본사에 정산합니다`,
    nbRate: 'NB 요율',
    nbRateHelp: (r: number) =>
      `NB 상품 판매금액의 ${r}%를 본사에 지급합니다. 예) 10만 원 팔면 ${won(r * 1000)}`,
    overrides: '별도 요율 상품',
    noValue: '없음',
  },
  where: { franchise: '가맹점 주문만', direct: '직영점 제외' },
  more: (n: number) => `외 ${n}개`,
} as const;

/** 상품 줄의 물류수수료 · 본사 장려금이 백과사전 규칙과 다를 때 경고 칸 */
export const RULE_DIFF = {
  label: '규칙과 다름',
  help: '정산 백과사전 규칙과 다르게 정해져 있습니다. 일부러 바꾼 것이면 그대로 두셔도 됩니다.',
  item: (kind: string, want: string, now: string) => `${kind}: 규칙 ${want} · 지금 ${now}`,
} as const;

/** 정성 PB 나누기 줄 — "견적가 23,300 = 매입 13,980 + 장한 몫 1,631(7%) + 본사 정산 7,689" */
export const JANGSUNG_SPLIT = {
  column: '정성 정산 나누기',
  columnHelp:
    '정성 브랜드 PB 상품의 견적가를 매입 · 장한 몫 · 본사 정산으로 나눕니다. 마진율을 바꾸면 같이 바뀝니다. 예) 23,300원 = 매입 13,980원 + 장한 1,631원(7%) + 본사 7,689원',
  short: (jangsung: number, hq: number) =>
    `장한 ${jangsung.toLocaleString('ko-KR')} · 본사 ${hq.toLocaleString('ko-KR')}`,
  /** 표 안 둘째 줄 — "마진 40% = 7% + 33%" */
  relationShort: (margin: number, rate: number) =>
    `마진 ${margin}% = ${rate}% + ${Math.round((margin - rate) * 10) / 10}%`,
  formula: (price: number, cost: number, jangsung: number, rate: number, hq: number) =>
    `견적가 ${won(price)} = 매입 ${won(cost)} + 장한 몫 ${won(jangsung)}(${rate}%) + 본사 정산 ${won(hq)}`,
  /** ⓘ — "마진율 40% = 장한 7% + 본사 33%" */
  relation: (margin: number, rate: number) =>
    `마진율 ${margin}% = 장한 ${rate}% + 본사 ${Math.round((margin - rate) * 10) / 10}%`,
  settleCost: '정산가 지정 상품이라 본사에 보여 주는 매입가로 나눕니다',
  loss: '본사 정산이 0원보다 적습니다 — 견적가가 매입가 + 장한 몫보다 낮습니다',
  none: '–',
  zero: '0원 판매 · 별도 규칙',
  zeroHelp:
    '0원 소스입니다. 장한유통이 소스를 사서 매장에 0원으로 팔고, 매장은 소스값을 본사에 내며, 본사가 장한유통에 수수료를 드립니다. 그래서 견적가를 매입 · 장한 몫 · 본사 정산으로 나누지 않습니다(정산 백과사전 「장한유통 PB 정산」 부막 참고).',
} as const;

/** 줄 규칙 칩 모양 — 백과사전 PAY_RULE_TONE 과 같은 뜻(건당 info · 요율 success · 매출제외 neutral).
 *  기본요율 · NB 요율은 대부분 줄에 붙는 기본이라 테두리만, 장한 몫(PB)은 전용 뱃지와 같은 색 */
export const LINE_TAG_STYLE: Record<
  LineTagKind,
  { tone?: 'brand' | 'info' | 'success' | 'neutral'; variant?: 'outline'; className?: string }
> = {
  logistics: { tone: 'brand' },
  'incentive-base': { tone: 'neutral', variant: 'outline' },
  'incentive-unit': { tone: 'info' },
  'incentive-rate': { tone: 'success' },
  'incentive-excluded': { tone: 'neutral' },
  'jangsung-pb': { className: 'chip-teal' },
  'jangsung-nb': { tone: 'neutral', variant: 'outline' },
};
