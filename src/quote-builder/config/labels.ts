// 화면에 보이는 말을 한 곳에 모은다 — 용어를 바꾸고 싶으면 이 파일만 고친다
import type { ApprovalStatus, FeeKind, FeeMode, PriceMode } from '../types';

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
