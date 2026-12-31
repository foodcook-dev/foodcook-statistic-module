// 장한유통(정성유통) — 물류수수료 + 매출장려금을 장한유통이 정산해서 본사에 바로 지급하는 브랜드
import type { JangsungBrand } from '../types';

export const JANGSUNG_INTRO = [
  '정성유통에서 넘어온 프랜차이즈 브랜드는 장한유통이 PB(전용) 상품과 NB(범용) 상품을 모두 정산합니다.',
  '물류수수료와 매출장려금까지 계산해서 프랜차이즈 본사에 바로 지급합니다.',
  '정산 엑셀은 정성유통에서 쓰던 양식을 그대로 씁니다.',
];

/** 정성유통 장려금 % — 모든 정성유통 브랜드의 전체 매출(PB + NB, 부가세 제외)에서 빠진다. 본사 지급액과 별도 */
export const JANGSUNG_INCENTIVE_RATE = 2;

export const JANGSUNG_BRANDS: JangsungBrand[] = [
  {
    id: 'osaka',
    name: '오사카멘치',
    nbRate: 3,
    pbMargin: 10,
    example: { item: '오사카멘치 우동육수 2kg EA', qty: 6, unitPrice: 42000, unitCost: 19360 },
    notes: ['PB 매입단가는 고정입니다. 바뀌면 SCM에서 알려 줍니다.'],
  },
  {
    id: 'anju',
    name: '안주일체',
    nbRate: 3,
    pbMargin: 7,
    example: { item: '안주일체 고기양념 2kg EA', qty: 78, unitPrice: 23300, unitCost: 13980 },
    notes: [
      '사계절실비식당 양정점(안주일체 대표가 운영하는 프랜차이즈) 견적서에도 안주일체 전용상품이 있습니다. 안주일체 정산 때 이 전용상품 금액만 함께 정산합니다.',
      '포클랜드 오징어는 손질 후 수량이 정해지지 않아 ERP 에는 오징어 매입비만 잡히고 손질비는 빠집니다. 마진 · 본사 정산은 (오징어값 + 손질비) ÷ 손질 후 나온 봉 수로 계산합니다. 예) 20kg 400,000원 + 손질비 100,000원 ÷ 50봉 = 1봉 10,000원(예시 숫자)',
      '속리산김치 · 포클랜드 오징어는 ERP 에 일반 상품으로 들어 있지만 전용상품으로 정산합니다. 속리산김치는 실제 매입가 30,000원이지만 본사 정산에는 36,000원으로 보여 줍니다(1개당 6,000원이 장한에 남습니다).',
      '스지는 운송비(약 18만 원)가 매입가에 들어가 있지 않습니다.',
    ],
  },
  {
    id: 'gaya',
    name: '가야왕족',
    nbRate: null,
    pbMargin: 8,
    since: '2026-12',
    example: { item: '가야왕족 감자탕소스 20kg용', qty: 1, unitPrice: 55000, unitCost: 44500 },
    notes: [
      '중량이 정해지지 않은 상품(비정량)이 있습니다. 박스당 매입가로 사고 15kg 기준 가격으로 판 뒤, 중량을 재서 부분환불합니다. 마진은 "총 판매금액 − 부분환불"로 봅니다.',
      '정산 엑셀에는 그달의 총 매입가 · 총 판매가 · 총 판매 kg이 함께 보여야 합니다.',
    ],
  },
  {
    id: 'gyeongsang',
    name: '갱상도식',
    nbRate: null,
    pbMargin: 9,
    since: '2026-12',
    example: { item: '갱상도식 돼지찌개소스 3kg*6', qty: 22, unitPrice: 45292, unitCost: 30195 },
    notes: [],
  },
  {
    id: 'bumak',
    name: '부막',
    nbRate: 4,
    pbMargin: 8,
    since: '2026-12',
    example: { item: '부막 양파장소스(10kg)', qty: 17, unitPrice: 25200, unitCost: 22000 },
    notes: [
      '0원 소스: 장한유통이 소스를 사서 매장에 0원으로 팝니다. 매장은 소스값을 부막 본사에 내고, 부막 본사가 장한유통에 수수료를 줍니다. 소스 매출이 부막 본사 매출로 잡히도록 하는 구조입니다.',
    ],
  },
  {
    id: 'simya',
    name: '심야식당홍',
    nbRate: null,
    pbMargin: 10,
    since: '2026-12',
    example: {
      item: '심야식당홍 우대창(3cm)(냉동)(국내산)',
      qty: 10,
      unitPrice: 8000,
      unitCost: 5500,
    },
    notes: [],
  },
  {
    id: 'handasot',
    name: '한다솥',
    nbRate: 3,
    pbMargin: 10,
    since: '2026-12',
    example: { item: '한다솥 소불고기솥밥소스', qty: 32, unitPrice: 23500, unitCost: 5830 },
    notes: [],
  },
  {
    id: 'minji',
    name: '민지슈퍼',
    nbRate: null,
    pbMargin: null,
    notes: ['물류수수료 · 매출장려금이 없습니다.'],
  },
  {
    id: 'jangsung-common',
    name: '정성유통 공통 견적서',
    nbRate: null,
    pbMargin: null,
    notes: [
      '쓰는 곳: 정성유통 거래 매장이 함께 쓰는 견적서(#320)입니다. 2026년 12월 기준 15곳으로, 민지슈퍼 4곳과 부산 · 울산 · 경남 · 경주 쪽 개별 식당 11곳(해물찜 · 고깃집 · 우동 · 중식 등)입니다.',
      '본사 지급액은 없고 정성유통 장려금만 빠집니다.',
    ],
  },
  {
    id: 'budeul',
    name: '부들파이터',
    nbRate: null,
    pbMargin: null,
    notes: ['본사 지급액은 없고 정성유통 장려금만 빠집니다.'],
  },
  {
    id: 'ents',
    name: '엔츠노래타운',
    nbRate: null,
    pbMargin: null,
    notes: [
      '본사 지급액은 없고 정성유통 장려금만 빠집니다.',
      '제주 매장은 간선업체가 파레트당 받는 금액을 아직 확인하지 못해 「간선비 미정」으로 둡니다.',
    ],
  },
  {
    id: 'sh',
    name: '에스에이치',
    nbRate: null,
    pbMargin: null,
    notes: [
      '본사 지급액은 없고 정성유통 장려금만 빠집니다.',
      '앱에서 매입하는 거래처에 가깝지만 정성유통 브랜드로 정산합니다.',
    ],
  },
];
