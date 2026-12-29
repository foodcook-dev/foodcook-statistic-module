// 정성유통 브랜드 상품 분류 예외 — ERP 상품타입 대신 사장님 수기 정산 리스트 기준으로 PB / NB 를 정하고,
// NB 상품 중 브랜드 기본 % 와 다른 별도 요율을 둔다. 견적서 · 장한 마진 대시보드가 같이 읽는다(규칙 원본은 여기 하나).
// 원가까지 바꾸는 상품은 cost-overrides.ts(속리산김치 · 포클랜드오징어)에 있다 — 여기는 분류 · 요율만.
//
// 기본 규칙(예외가 없을 때): ERP 상품타입 '전용' = PB, 그 밖(기본 · 범용) = NB, NB % 는 jangsung-pb.ts 의 nbRate

export type ErpProductType = '기본' | '범용' | '전용';

export interface ProductClass {
  productId: number;
  name: string;
  /** jangsung-pb.ts 의 브랜드 이름 */
  brand: string;
  /** 이 견적서들에서만 — 비우면 이 브랜드 전체 */
  quoteIds?: number[];
  /** ERP 에 들어 있는 상품타입(참고 · 확인용) */
  erpType: ErpProductType;
  /** 정산할 때 쓰는 분류 */
  settleAs: 'PB' | 'NB';
  /** NB 별도 요율 % — 비우면 브랜드 NB 기본 % */
  nbRate?: number;
  /** 왜 다른지 — 화면 툴팁 · 계산 내역에 그대로 보인다 */
  reason: string;
}

const MANUAL_PB =
  '사장님 수기 정산 리스트에 PB(전용)로 정산하는 상품입니다. ERP 상품타입은 기본입니다.';
const HANDA_SHEET = '한다솥 정산 엑셀(26년 10월) 「범용」 시트 기준';

export const PRODUCT_CLASSES: ProductClass[] = [
  // ── ERP 기본인데 PB 로 정산 ──
  {
    productId: 10138,
    name: '오사카멘치 우동육수 2kg EA',
    brand: '오사카멘치',
    erpType: '기본',
    settleAs: 'PB',
    reason: MANUAL_PB,
  },
  {
    productId: 10139,
    name: '오사카멘치 참깨드레싱 2KG EA',
    brand: '오사카멘치',
    erpType: '기본',
    settleAs: 'PB',
    reason: MANUAL_PB,
  },
  {
    productId: 10140,
    name: '오사카멘치 타르타르소스 2kg EA',
    brand: '오사카멘치',
    erpType: '기본',
    settleAs: 'PB',
    reason: MANUAL_PB,
  },
  {
    productId: 10141,
    name: '오사카멘치 멘치모노토 5kg EA',
    brand: '오사카멘치',
    erpType: '기본',
    settleAs: 'PB',
    reason: MANUAL_PB,
  },
  {
    productId: 9963,
    name: '부광 펼친고등어(노르웨이산)(260g내외)10',
    brand: '안주일체',
    erpType: '기본',
    settleAs: 'PB',
    reason: MANUAL_PB,
  },
  {
    productId: 10774,
    name: '부막 닭갈비소스 5kg EA (본사지원상품)',
    brand: '부막',
    erpType: '기본',
    settleAs: 'PB',
    reason: MANUAL_PB,
  },
  {
    productId: 10314,
    name: '심야식당홍 닭껍질 1kg EA',
    brand: '심야식당홍',
    erpType: '기본',
    settleAs: 'PB',
    reason: MANUAL_PB,
  },

  // ── 한다솥 NB 별도 요율(브랜드 NB 기본 3%) ──
  {
    productId: 10337,
    name: '한다솥 삼치(국내산) 10kg BOX',
    brand: '한다솥',
    erpType: '전용',
    settleAs: 'NB',
    nbRate: 8,
    reason: `ERP 에는 전용이지만 범용(NB)으로 정산하고, 본사 지급은 8% 입니다(${HANDA_SHEET}).`,
  },
  {
    productId: 10329,
    name: '한다솥 갈치(세네갈) 10kg BOX',
    brand: '한다솥',
    erpType: '전용',
    settleAs: 'NB',
    nbRate: 8,
    reason: `ERP 에는 전용이지만 범용(NB)으로 정산하고, 본사 지급은 8% 입니다(${HANDA_SHEET}).`,
  },
  {
    productId: 10347,
    name: '한다솥 임연수(러시아) 5kg BOX',
    brand: '한다솥',
    erpType: '전용',
    settleAs: 'NB',
    nbRate: 8,
    reason: `ERP 에는 전용이지만 범용(NB)으로 정산하고, 본사 지급은 8% 입니다(${HANDA_SHEET}).`,
  },
  {
    productId: 10332,
    name: '한다솥 무라오징어(페루산) 4kg BOX',
    brand: '한다솥',
    erpType: '기본',
    settleAs: 'NB',
    nbRate: 8,
    reason: `범용(NB) 상품 중 본사 지급이 8% 인 생선입니다(${HANDA_SHEET}).`,
  },
  {
    productId: 10488,
    name: '코호연어살(탈피)(칠레산) 10kg BOX',
    brand: '한다솥',
    erpType: '기본',
    settleAs: 'NB',
    nbRate: 8,
    reason: `범용(NB) 상품 중 본사 지급이 8% 인 생선입니다(${HANDA_SHEET}).`,
  },
  {
    productId: 10505,
    name: '자반고등어(노르웨이)(20손중) 12.5kg BOX',
    brand: '한다솥',
    erpType: '범용',
    settleAs: 'NB',
    nbRate: 5,
    reason: `범용(NB) 상품 중 본사 지급이 5% 인 생선입니다(${HANDA_SHEET}).`,
  },

  // ── 한다솥 ERP 전용이지만 NB(기본 3%) ──
  {
    productId: 10340,
    name: '한다솥 생선박스(소) 100개입 BOX',
    brand: '한다솥',
    erpType: '전용',
    settleAs: 'NB',
    reason: `ERP 에는 전용이지만 범용(NB)으로 정산합니다(${HANDA_SHEET}).`,
  },
  {
    productId: 10343,
    name: '한다솥 수저집(5000매입) BOX',
    brand: '한다솥',
    erpType: '전용',
    settleAs: 'NB',
    reason: `ERP 에는 전용이지만 범용(NB)으로 정산합니다(${HANDA_SHEET}).`,
  },
  {
    productId: 10351,
    name: '한다솥 칵테일냅킨(갈색)[7000매] BOX',
    brand: '한다솥',
    erpType: '전용',
    settleAs: 'NB',
    reason: `ERP 에는 전용이지만 범용(NB)으로 정산합니다(${HANDA_SHEET}).`,
  },
];

/** 상품 · 브랜드(· 견적서)에 맞는 분류 예외 — 없으면 null */
export const findProductClass = (productId: number, brand: string, quoteId?: number) =>
  PRODUCT_CLASSES.find(
    (c) =>
      c.productId === productId &&
      c.brand === brand &&
      (!c.quoteIds || quoteId == null || c.quoteIds.includes(quoteId)),
  ) ?? null;

/** 브랜드 특이사항에 덧붙이는 분류 예외 문장 — 백과사전 · 견적서가 같은 문장을 쓴다 */
export function productClassNotes(brand: string): string[] {
  const list = PRODUCT_CLASSES.filter((c) => c.brand === brand);
  const pb = list.filter((c) => c.settleAs === 'PB');
  const nbFromExclusive = list.filter((c) => c.settleAs === 'NB' && c.erpType === '전용');
  const rated = list.filter((c) => c.nbRate != null);
  const names = (cs: ProductClass[]) => cs.map((c) => `${c.name}(${c.productId})`).join(' · ');
  return [
    ...(pb.length
      ? [`다음 상품은 ERP 에 기본으로 들어 있지만 PB(전용)로 정산합니다: ${names(pb)}`]
      : []),
    ...(nbFromExclusive.length
      ? [`다음 상품은 ERP 에 전용으로 들어 있지만 NB(범용)로 정산합니다: ${names(nbFromExclusive)}`]
      : []),
    ...(rated.length
      ? [
          `다음 NB 상품은 브랜드 기본 % 대신 별도 요율로 본사에 지급합니다: ${rated.map((c) => `${c.name}(${c.productId}) ${c.nbRate}%`).join(' · ')}`,
        ]
      : []),
  ];
}
