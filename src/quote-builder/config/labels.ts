// 화면에 보이는 말을 한 곳에 모은다 — 용어를 바꾸고 싶으면 이 파일만 고친다
import type { ApprovalStatus, FeeKind, FeeMode, PriceMode } from '../types';
// 견적서 목록 타입 — 직원1 데이터와 합칠 때 '../types' 로 옮긴다
import type { EstimateStatus, ProductType } from '../api/estimate-list.stub';

export const L = {
  listPrice: '기본가',
  purchase: '매입가',
  invoicePurchase: '계산서 매입가',
  price: '견적가',
  logistics: '물류수수료',
  incentive: '본사 장려금',
  final: '최종 견적가',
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
    help: '기본가에서 %만큼 깎습니다. 음수면 기본가보다 비싸게 팝니다',
  },
  fixed_margin: {
    label: '고정마진율',
    short: '마진율',
    easy: '매입가에 % 마진 붙이기',
    unit: '%',
    help: '매입가에 마진 %를 붙입니다',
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
  기본: { tone: 'neutral', help: '기본 상품입니다' },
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
