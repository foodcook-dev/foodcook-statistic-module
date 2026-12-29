// 화면에 보이는 말을 한 곳에 모은다 — 용어를 바꾸고 싶으면 이 파일만 고친다
import type { Tone } from '@foodcook/ui';
import type { PayBasis, Term } from '../types';

/** 정리 기준 월 — 요율이 바뀌면 데이터와 같이 고친다 */
export const BASE_MONTH = '2026년 12월';

export const NAV = [
  { to: '/', label: '처음 보는 분께', end: true },
  { to: '/partners', label: '파트너사 정산' },
  { to: '/incentive', label: '프랜차이즈 매출장려금' },
  { to: '/jangsung', label: '정성유통 브랜드 정산' },
  { to: '/notes', label: '헷갈리기 쉬운 점' },
] as const;

export const BASIS: Record<PayBasis, { label: string; help: string; tone: Tone }> = {
  per_unit: {
    label: '건당지급',
    help: '상품이 한 개 나갈 때마다 정해진 금액을 지급합니다',
    tone: 'info',
  },
  rate: { label: '요율지급', help: '기본요율과 다른 %로 지급합니다', tone: 'success' },
  excluded: { label: '매출제외', help: '매출장려금을 아예 지급하지 않습니다', tone: 'neutral' },
};

/** 지급 기준 칩 색 — 기본요율 + 품목별 기준. 카드 · 표 · 상세에서 같은 색을 쓴다 */
export const PAY_RULE_TONE: Record<'base' | PayBasis, Tone> = {
  base: 'brand',
  per_unit: BASIS.per_unit.tone,
  rate: BASIS.rate.tone,
  excluded: BASIS.excluded.tone,
};

/** 용어 사전 — 정산을 처음 보는 분이 먼저 알아야 할 말 */
export const TERMS: Term[] = [
  {
    id: 'pb-nb',
    word: 'PB / NB 상품',
    aka: ['PB', 'NB', '전용상품', '범용상품'],
    meaning:
      'PB(전용)는 특정 프랜차이즈만 쓰는 상품이고, NB(범용)는 어느 매장이나 사는 일반 상품입니다.',
    example: '수국칼 매운김치분말은 PB, 오뚜기 미향은 NB입니다.',
  },
  {
    id: 'app-fee',
    word: '앱 수수료',
    aka: ['어플 수수료', '앱 사용료'],
    meaning: '파트너사가 식자재쿡 · 브랜드쿡 앱으로 판 금액에서 쿡이 떼는 수수료입니다.',
    example: '수랑푸드 일반 가맹점 매출 100만 원 → 앱 수수료 6.6% = 66,000원',
  },
  {
    id: 'logistics',
    word: '물류수수료',
    meaning:
      '장한유통이 PB(전용) 상품 매출의 일부를 프랜차이즈 본사에 돌려주는 돈입니다. 쿡을 거쳐 본사에 전달합니다.',
    example: '수국칼 매운김치분말 가맹점 1개 판매 → 133,600원',
  },
  {
    id: 'incentive',
    word: '매출장려금',
    aka: ['장려금', '본사 장려금'],
    meaning:
      '식자재쿡이 NB(범용) 상품 매출의 일부를 프랜차이즈 본사에 돌려주는 돈입니다. 매월 25일에 정산합니다.',
    example: '기본요율 3% 브랜드가 한 달 NB 매출 1,000만 원 → 30만 원',
  },
  {
    id: 'base-rate',
    word: '기본요율',
    meaning: '프랜차이즈마다 정해진 매출장려금 %입니다. 전체 매출에 곱하되, 일부 품목은 뺍니다.',
    example: '현풍 닭칼국수 기본요율 3%',
  },
  {
    id: 'per-unit',
    word: '건당지급',
    aka: ['옵션지급금', '옵션 지급금'],
    meaning: '상품 한 개가 나갈 때마다 정해진 금액을 지급합니다. 이 상품은 기본요율에서 뺍니다.',
    example: '상상짬뽕 콩 식용유 1개 → 1,000원',
  },
  {
    id: 'rate-pay',
    word: '요율지급',
    meaning: '기본요율과 다른 %를 따로 정해 둔 상품입니다.',
    example: '현풍 닭칼국수의 닭 상품은 3%가 아니라 2%',
  },
  {
    id: 'excluded',
    word: '매출제외',
    meaning:
      '매출장려금을 아예 주지 않는 상품입니다. 할인 없이 식자재쿡 마진으로 파는 상품이고, 보통 프랜차이즈 PB나 식자재쿡 PB입니다.',
    example: '밥풀떼기 PB — [밥풀전용상품] 얼큰다대기(상품번호 2410)',
  },
  {
    id: 'store-type',
    word: '가맹점 / 직영점',
    meaning:
      '가맹점은 본사와 계약한 점주 매장, 직영점은 본사가 직접 운영하는 매장입니다. 물류수수료는 가맹점 주문에만 붙습니다.',
    example: '주식회사 수국칼(직영) 주문은 물류수수료 계산에서 뺍니다.',
  },
  {
    id: 'apps',
    word: '브랜드쿡 / 식자재쿡',
    meaning:
      '브랜드쿡은 프랜차이즈 매장이 쓰는 앱, 식자재쿡은 일반 매장이 쓰는 앱입니다. 앱마다 수수료가 다릅니다.',
    example: '수랑푸드: 브랜드쿡 4.95%, 식자재쿡 6.6%',
  },
];
