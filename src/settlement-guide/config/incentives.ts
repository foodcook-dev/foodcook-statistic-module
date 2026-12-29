// 프랜차이즈 매출장려금 — 브랜드별 기본요율 · 건당지급 · 요율지급 · 매출제외
import type { FranchiseIncentive, IncentiveItem } from '../types';

/** 매출장려금 정산일(매월) */
export const INCENTIVE_PAY_DAY = 25;

/** 닭칼국수 브랜드 공통 매출제외 — 손질 · 원물배추 6종 */
const CABBAGE_EXCLUDED: IncentiveItem[] = [
  { name: '손질배추 11kg내외(52) 5입 특 국내산', productNo: '2549', basis: 'excluded' },
  { name: '손질배추 55사이즈 5입 특 국내산', productNo: '4995', basis: 'excluded' },
  { name: '손질배추 2.5kg내외(52) 포기 특 국내산', productNo: '2551', basis: 'excluded' },
  { name: '특대 손질배추(55/5입/통/15kg내외)', productNo: '3115', basis: 'excluded' },
  { name: '원물배추 52 3입 특 국내산', productNo: '3776', basis: 'excluded' },
  { name: '상 손질배추(52/5입/통/8.5kg내외)', productNo: '2636', basis: 'excluded' },
];

/** 브랜드 공통 매출제외 — 식자재쿡 PB · 식용유 16종(매출장려금 운영 정책 시트 기준) */
const COOK_PB_EXCLUDED: IncentiveItem[] = [
  { name: '[파격특가] 식자재쿡 콩식용유(100%) 18L 말', productNo: '2065', basis: 'excluded' },
  { name: '식자재쿡 계란(대란) 30구 판', productNo: '1560', basis: 'excluded' },
  { name: '식자재쿡 계란(중란) 30구 판', productNo: '2474', basis: 'excluded' },
  { name: '식자재쿡 락스 13L 말', productNo: '661', basis: 'excluded' },
  { name: '식자재쿡 메뚜기쌀 20kg 포대 보통등급', productNo: '2805', basis: 'excluded' },
  { name: '식자재쿡 친환경퐁퐁 13kg 말', productNo: '673', basis: 'excluded' },
  { name: '식자재쿡 메뚜기쌀 20kg 포대 상등급', productNo: '176', basis: 'excluded' },
  { name: '식자재쿡 계란(특란) 30구 판', productNo: '1666', basis: 'excluded' },
  { name: '식자재쿡 식기세척기린스 20kg 말', productNo: '672', basis: 'excluded' },
  { name: '식자재쿡 식기세척기세제 20kg 말', productNo: '671', basis: 'excluded' },
  { name: '동원 식용유 18L 말', productNo: '4447', basis: 'excluded' },
  { name: '롯데 식용유 18L 말', productNo: '4394', basis: 'excluded' },
  { name: '대상 쉐프원식용유 18L 말', productNo: '4931', basis: 'excluded' },
  { name: '오뚜기 식용유(초록) 18L 말', productNo: '4928', basis: 'excluded' },
  { name: '(5판묶음) 식자재쿡 계란(대란) 30구', productNo: '9812', basis: 'excluded' },
  { name: '(5판묶음) 식자재쿡 계란(특란) 30구', productNo: '9811', basis: 'excluded' },
];

/** 콩식용유(2065)가 없는 브랜드용 — 식자재쿡 PB · 식용유 15종 */
const COOK_PB_EXCLUDED_NO_SOY = COOK_PB_EXCLUDED.filter((i) => i.productNo !== '2065');

export const INCENTIVES: FranchiseIncentive[] = [
  {
    id: 'sangsang',
    names: ['상상짬뽕'],
    baseRates: [{ rate: 2 }],
    items: [
      {
        name: '[파격특가] 식자재쿡 콩식용유(100%) 18L 말',
        productNo: '2065',
        basis: 'per_unit',
        amount: 1000,
      },
      { name: '식자재쿡 계란(대란) 30구 판', productNo: '1560', basis: 'excluded' },
      { name: '식자재쿡 계란(중란) 30구 판', productNo: '2474', basis: 'excluded' },
      { name: '식자재쿡 락스 13L 말', productNo: '661', basis: 'excluded' },
      { name: '식자재쿡 메뚜기쌀 20kg 포대 보통등급', productNo: '2805', basis: 'excluded' },
      { name: '식자재쿡 친환경퐁퐁 13kg 말', productNo: '673', basis: 'excluded' },
      { name: '식자재쿡 메뚜기쌀 20kg 포대 상등급', productNo: '176', basis: 'excluded' },
      { name: '식자재쿡 계란(특란) 30구 판', productNo: '1666', basis: 'excluded' },
      { name: '식자재쿡 식기세척기린스 20kg 말', productNo: '672', basis: 'excluded' },
      { name: '식자재쿡 식기세척기세제 20kg 말', productNo: '671', basis: 'excluded' },
      { name: '동원 식용유 18L 말', productNo: '4447', basis: 'per_unit', amount: 1000 },
      { name: '롯데 식용유 18L 말', productNo: '4394', basis: 'per_unit', amount: 1000 },
      { name: '대상 쉐프원식용유 18L 말', productNo: '4931', basis: 'per_unit', amount: 1000 },
      { name: '오뚜기 식용유(초록) 18L 말', productNo: '4928', basis: 'per_unit', amount: 1000 },
      { name: '(5판묶음) 식자재쿡 계란(대란) 30구', productNo: '9812', basis: 'excluded' },
      { name: '(5판묶음) 식자재쿡 계란(특란) 30구', productNo: '9811', basis: 'excluded' },
    ],
    notes: [
      '식용유 5종은 1개당 1,000원을 지급하고, 기본요율 계산에서 뺍니다.',
      '식자재쿡 PB(계란 · 쌀 · 세제 등) 11종은 매출제외로, 매출장려금을 지급하지 않습니다.',
    ],
  },
  {
    id: 'hyunpung',
    names: ['현풍 닭칼국수'],
    baseRates: [{ rate: 3 }],
    items: [
      { name: '싱싱 / 오리슬라이스 1kg 국내산', productNo: '4445', basis: 'rate', rate: 2 },
      {
        name: '싱싱 / 수국칼 삼계 55-66호 마리 (국내산)',
        productNo: '3897',
        basis: 'rate',
        rate: 2,
      },
      { name: '싱싱 / 냉동닭다리정육(브라질산) 2kg', productNo: '3857', basis: 'rate', rate: 2 },
      { name: '싱싱 / 14호 온마리 (국내산)', productNo: '2807', basis: 'rate', rate: 2 },
      { name: '싱싱 / 14호 찜닭용 23각', productNo: '2806', basis: 'rate', rate: 2 },
      { name: '싱싱 / 다리뼈 kg (국내산)', productNo: '2671', basis: 'rate', rate: 2 },
      { name: '싱싱 / 몸통뼈 kg (국내산)', productNo: '2670', basis: 'rate', rate: 2 },
      { name: '싱싱 / 11호 온마리 (국내산)', productNo: '2660', basis: 'rate', rate: 2 },
      { name: '싱싱 / 노계 (국내산)', productNo: '2659', basis: 'rate', rate: 2 },
      { name: '싱싱 / 11호 찜닭용 23각 마리 (국내산)', productNo: '2652', basis: 'rate', rate: 2 },
      { name: '싱싱 / 삼계 55-66호 마리 (국내산)', productNo: '2651', basis: 'rate', rate: 2 },
      { name: '싱싱 / 냉장박피닭가슴살 kg (국내산)', productNo: '2650', basis: 'rate', rate: 2 },
      { name: '싱싱 / 냉장닭다리살 kg (국내산)', productNo: '2649', basis: 'rate', rate: 2 },
      { name: '싱싱 / 닭뼈 kg (국내산)', productNo: '2653', basis: 'rate', rate: 2 },
      ...CABBAGE_EXCLUDED,
      {
        name: '[현풍전용상품]특대 손질배추(55/5입/15kg내외)',
        productNo: '2937',
        basis: 'excluded',
      },
      { name: '[현풍전용상품]상 손질배추(52/5입/8.5kg내외)', productNo: '2635', basis: 'excluded' },
      {
        name: '[현풍전용상품]손질배추 11kg내외(52) 5입 특 국내산',
        productNo: '2548',
        basis: 'excluded',
      },
      ...COOK_PB_EXCLUDED,
    ],
    notes: [
      '싱싱 닭 상품 14종은 기본요율 3% 대신 2%로 지급합니다.',
      '손질배추 9종(현풍 전용 3종 포함)과 식자재쿡 PB · 식용유 16종은 매출제외입니다.',
    ],
  },
  {
    id: 'eonyang',
    names: ['언양 닭칼국수'],
    baseRates: [{ rate: 2 }],
    items: [
      { name: '[언양전용상품]물티슈[1박스,400매]', productNo: '3118', basis: 'excluded' },
      { name: '[언양전용상품] 앞치마(마킹 o)[1박스,1000장]', productNo: '3116', basis: 'excluded' },
      { name: '[언양전용상품]상 손질배추(52/5입/8.5kg내외)', productNo: '3113', basis: 'excluded' },
      {
        name: '[언양전용상품]손질배추 11kg내외(52) 5입 특 국내산',
        productNo: '3112',
        basis: 'excluded',
      },
      {
        name: '[언양전용상품]특대 손질배추(55/5입/15kg내외)',
        productNo: '3111',
        basis: 'excluded',
      },
      { name: '[언양전용상품]상 원물배추(52/3입/7kg내외)', productNo: '3110', basis: 'excluded' },
      {
        name: '[언양전용상품]원물배추 10kg내외(52) 3입 특 국내산',
        productNo: '3109',
        basis: 'excluded',
      },
      {
        name: '[언양전용상품]특대 원물배추(55/3입/11kg내외)',
        productNo: '3108',
        basis: 'excluded',
      },
      ...CABBAGE_EXCLUDED,
      ...COOK_PB_EXCLUDED,
    ],
    notes: [
      '건당지급 · 요율지급 상품 없이, 기본요율 2%만 지급합니다.',
      '언양 전용상품 8종(물티슈 · 앞치마 · 배추), 손질배추 6종, 식자재쿡 PB · 식용유 16종은 매출제외입니다.',
    ],
  },
  {
    id: 'choigo',
    names: ['최고 닭칼국수'],
    baseRates: [{ rate: 3 }],
    items: [...CABBAGE_EXCLUDED, ...COOK_PB_EXCLUDED],
    notes: [
      '건당지급 · 요율지급 상품 없이, 기본요율 3%만 지급합니다.',
      '손질배추 6종, 식자재쿡 PB · 식용유 16종은 매출제외입니다.',
    ],
  },
  {
    id: 'frush',
    names: ['프루쉬'],
    baseRates: [{ rate: 0 }],
    items: [
      {
        name: '엔에프에스 크림치즈에그필링소스 1kg EA',
        productNo: '329',
        basis: 'per_unit',
        amount: 500,
      },
      {
        name: '코다노 스위트크림치즈무스 1kg EA',
        productNo: '418',
        basis: 'per_unit',
        amount: 500,
      },
    ],
    notes: [
      'PB 상품이 없고, 위 두 상품만 건당 500원을 지급합니다.',
      '매출이 적어 6개월~1년에 한 번씩 계산서 발행을 요청합니다. 여러 달 파일을 모아 금액을 정리해야 합니다.',
    ],
  },
  {
    id: 'hwaban',
    names: ['화반'],
    baseRates: [{ rate: 0 }],
    items: [
      {
        name: '해표 순창궁태양초고추장 14kg 말',
        productNo: '3365',
        basis: 'per_unit',
        amount: 2400,
      },
      { name: '순창 진간장 13L 말', productNo: '1523', basis: 'per_unit', amount: 500 },
      { name: '오감만찬 땅콩조림 4kg EA', productNo: '3405', basis: 'per_unit', amount: 1000 },
      {
        name: '일등초 굵은고추가루김치용 1kg EA 중국산',
        productNo: '2289',
        basis: 'per_unit',
        amount: 100,
      },
      { name: '범일 콩된장 14kg 말', productNo: '302', basis: 'per_unit', amount: 200 },
      { name: '오뚜기 미향 18L 말', productNo: '1875', basis: 'per_unit', amount: 900 },
      {
        name: '절단꽃게 S 5.4kg(450g*12) 박스 중국산',
        productNo: '3406',
        basis: 'per_unit',
        amount: 2600,
      },
      { name: '스프라이트 500ml*24 박스', productNo: '2234', basis: 'per_unit', amount: 620 },
      {
        name: '화반 돈민찌 1kg EA 국내산 (토,일 배송불가)',
        productNo: '3418',
        basis: 'per_unit',
        amount: 400,
      },
      { name: '풍년들 맛김치 10kg BOX 중국산', productNo: '2611', basis: 'per_unit', amount: 600 },
    ],
    notes: ['상품마다 건당지급 금액이 모두 다릅니다.'],
  },
  {
    id: 'kimchijjim',
    names: ['김치찜이최고야'],
    baseRates: [{ rate: 3 }],
    items: [
      ...COOK_PB_EXCLUDED,
      {
        name: '김치찜이최고야 삼겹 1.6cm찜 5kg EA 스페인',
        productNo: '10093',
        basis: 'per_unit',
        amount: 3370,
      },
    ],
    notes: [
      '삼겹은 물류수수료 성격이지만 건당지급(옵션지급금)으로 지급합니다. 삼겹의 수수료는 장한유통에서 받기 때문입니다.',
      '식자재쿡 PB · 식용유 16종은 매출제외입니다.',
    ],
  },
  {
    id: '4242',
    names: ['4242 샌드위치'],
    baseRates: [{ rate: 5 }],
    items: [
      { name: '사조 불고기구이햄 1kg EA', productNo: '3773', basis: 'excluded' },
      ...COOK_PB_EXCLUDED,
    ],
    notes: [
      '사조 불고기구이햄은 4242 PB로, 식자재쿡 PB가 아닌데도 매출제외로 들어가 있는 예외 상품입니다.',
      '식자재쿡 PB · 식용유 16종은 매출제외입니다.',
    ],
  },
  {
    id: 'sugukkal',
    names: ['수국칼'],
    baseRates: [{ rate: 0 }],
    items: [],
    notes: [
      '건당지급 상품이 여럿 있지만 한 가지 기준으로 정리되어 있지 않아 따로 관리합니다. 담당자에게 확인합니다.',
    ],
    exception: true,
  },
  {
    id: 'bobpul',
    names: ['밥풀떼기'],
    baseRates: [
      { label: '카드결제 불가 견적서', rate: 3 },
      { label: '카드결제 가능 견적서(용호)', rate: 1.3 },
    ],
    items: [
      { name: '밥풀 냉면농축액 5kg EA', productNo: '5341', basis: 'excluded' },
      { name: '밥풀냉면농축액 4.6kg EA (밥풀)', productNo: '5006', basis: 'excluded' },
      { name: '밥풀냉면 BOX (밥풀)', productNo: '5005', basis: 'excluded' },
      { name: '밀면 BOX (밥풀)', productNo: '4259', basis: 'excluded' },
      { name: '쿠폰(2갑) SET (밥풀)', productNo: '3473', basis: 'excluded' },
      { name: '[밥풀전용상품] 기름', productNo: '2431', basis: 'excluded' },
      { name: '냉면농축액 4ea BOX (밥풀)', productNo: '2430', basis: 'excluded' },
      { name: '[밥풀범용상품] 알', productNo: '2429', basis: 'excluded' },
      { name: '찌개/찜스티커 EA (밥풀)', productNo: '2428', basis: 'excluded' },
      { name: '젓갈스티커 EA (밥풀)', productNo: '2427', basis: 'excluded' },
      { name: '쌈장스티커 EA (밥풀)', productNo: '2426', basis: 'excluded' },
      { name: '서비스스티커 EA (밥풀)', productNo: '2425', basis: 'excluded' },
      { name: '봉투(대) 5봉 EA (밥풀)', productNo: '2424', basis: 'excluded' },
      { name: '덮밥/비빔밥스티커 EA (밥풀)', productNo: '2423', basis: 'excluded' },
      { name: '물/비빔/불 스티커 EA (밥풀)', productNo: '2422', basis: 'excluded' },
      { name: '국밥 스티커 EA (밥풀)', productNo: '2421', basis: 'excluded' },
      { name: '불냉면소스 EA (밥풀)', productNo: '2420', basis: 'excluded' },
      { name: '꿀배양념장(만능) EA (밥풀)', productNo: '2419', basis: 'excluded' },
      { name: '냉면농축액 EA (밥풀)', productNo: '2418', basis: 'excluded' },
      { name: '매콤덮밥소스(매콤달콤) EA (밥풀)', productNo: '2417', basis: 'excluded' },
      { name: '봉투(소) BOX (밥풀)', productNo: '2416', basis: 'excluded' },
      { name: '덮밥소스 EA (밥풀)', productNo: '2415', basis: 'excluded' },
      { name: '[밥풀전용상품] 얼큰다대기', productNo: '2410', basis: 'excluded' },
      { name: '국밥다대기 EA (밥풀)', productNo: '2409', basis: 'excluded' },
      { name: '세절김치(녹색) BOX (밥풀)', productNo: '2408', basis: 'excluded' },
      { name: '김치찜김치(노랑색) BOX (밥풀)', productNo: '2407', basis: 'excluded' },
      { name: '김치찌개김치(파란색) BOX (밥풀)', productNo: '2406', basis: 'excluded' },
      { name: '[밥풀전용상품] 햄', productNo: '2402', basis: 'excluded' },
      { name: '[밥풀범용상품] 비엔나', productNo: '2401', basis: 'excluded' },
      { name: '[밥풀범용상품] 참치', productNo: '2400', basis: 'excluded' },
      { name: '[밥풀범용상품] 김', productNo: '2396', basis: 'excluded' },
      { name: '냉면 BOX (밥풀)', productNo: '1975', basis: 'excluded' },
      ...COOK_PB_EXCLUDED_NO_SOY,
      { name: '진산물산 냉면용김치 3kg EA', productNo: '1852', basis: 'excluded' },
      { name: '스프라이트 500ml*24 박스', productNo: '2234', basis: 'excluded' },
      { name: '코카콜라 콜라 500ml*24 박스', productNo: '2231', basis: 'excluded' },
      { name: '오뚜기제유 옛골참기름 1.5L EA', productNo: '2260', basis: 'excluded' },
      { name: '풍년들 맛김치 10kg BOX 중국산', productNo: '2611', basis: 'excluded' },
      { name: '풍년들 포기배추김치 10kg BOX 중국산', productNo: '2638', basis: 'excluded' },
      { name: '풍년들 깍두기 10kg BOX 중국산', productNo: '1468', basis: 'excluded' },
      { name: '펩시콜라 제로슈가라임 500ml*20 박스', productNo: '2487', basis: 'excluded' },
      { name: '환타파인 355ml*24 박스', productNo: '2243', basis: 'excluded' },
      { name: '환타파인 500ml*24 박스', productNo: '3372', basis: 'excluded' },
    ],
    notes: [
      '견적서가 2개입니다. 카드결제가 되는 견적서는 카드수수료(1.7%)만큼 기본요율이 낮습니다.',
      '풍년들 상품은 식자재쿡 가격이 더 낮아 점주 문의가 있었습니다. 그래서 브랜드쿡 가격을 낮추고 매출제외로 바꿨습니다.',
      '밥풀 전용 · 범용 상품 32종, 식자재쿡 PB · 식용유 15종, 음료 · 김치 등 10종은 매출제외입니다.',
    ],
  },
  {
    id: 'sooyang',
    names: ['숯양두마리치킨'],
    baseRates: [{ rate: 3 }],
    items: [...COOK_PB_EXCLUDED_NO_SOY],
    notes: ['식자재쿡 PB · 식용유 15종은 매출제외입니다.'],
  },
  {
    id: 'group3',
    names: ['교동닭칼국수', '경주', '한우국밥만', '주파수', '정성'],
    baseRates: [{ rate: 3 }],
    items: [...COOK_PB_EXCLUDED],
    notes: [
      '다섯 브랜드 모두 기본요율 3%이고, 매출제외 상품도 같습니다.',
      '식자재쿡 PB · 식용유 16종은 매출제외입니다.',
    ],
  },
  {
    id: 'jeonegg',
    names: ['전에그집'],
    baseRates: [{ rate: 3 }],
    items: [
      ...COOK_PB_EXCLUDED,
      // 상품번호가 시트에 아직 없다
      { name: '전에그집 고추장소스 16kg BOX', basis: 'excluded' },
      { name: '전에그집 간장소스 16kg BOX', basis: 'excluded' },
      { name: '전에그집 다대기양념장 16kg BOX', basis: 'excluded' },
    ],
    notes: ['식자재쿡 PB · 식용유 16종과 전에그집 소스 3종은 매출제외입니다.'],
  },
  {
    id: 'parkmanseok',
    names: ['박만석 돼지곰탕'],
    baseRates: [{ rate: 3 }],
    items: [...COOK_PB_EXCLUDED],
    notes: [
      '계산서 발행이 어려워 사업소득(프리랜서)으로 지급합니다.',
      '식자재쿡 PB · 식용유 16종은 매출제외입니다.',
    ],
  },
  {
    id: 'jojolux',
    names: ['조조룩스'],
    baseRates: [{ rate: 5 }],
    items: [
      { name: '생칵테일새우 26/30 900g*10ea BOX', productNo: '4551', basis: 'rate', rate: 2 },
      ...COOK_PB_EXCLUDED,
    ],
    notes: [
      '생칵테일새우는 기본요율 5% 대신 2%로 지급합니다.',
      '식자재쿡 PB · 식용유 16종은 매출제외입니다.',
    ],
  },
  {
    id: 'mongi',
    names: ['몽이두마리치킨'],
    baseRates: [{ rate: 5 }],
    items: [
      {
        name: '바로 눈꽃치즈시즈닝 500g EA',
        productNo: '2776',
        basis: 'per_unit',
        amount: 1700,
      },
      ...COOK_PB_EXCLUDED,
    ],
    notes: [
      '바로 눈꽃치즈시즈닝은 1개당 1,700원을 지급하고, 기본요율 계산에서 뺍니다.',
      '식자재쿡 PB · 식용유 16종은 매출제외입니다.',
    ],
  },
  {
    id: 'today',
    names: ['오늘해닭발'],
    baseRates: [{ rate: 5 }],
    items: [...COOK_PB_EXCLUDED],
    notes: ['식자재쿡 PB · 식용유 16종은 매출제외입니다.'],
  },
];

/** 매출장려금 지급 기준 4종 — 그림 카드 */
export const PAY_RULES = [
  {
    key: 'base',
    title: '기본요율',
    body: '전체 매출 × 브랜드별 %',
    example: '매출 100만 원 × 3% = 3만 원',
  },
  {
    key: 'per_unit',
    title: '건당지급',
    body: '상품 1개당 정해진 금액 (기본요율에서 뺌)',
    example: '콩 식용유 10개 × 1,000원 = 1만 원',
  },
  {
    key: 'rate',
    title: '요율지급',
    body: '특정 상품만 다른 %',
    example: '현풍 닭 상품 2%',
  },
  {
    key: 'excluded',
    title: '매출제외',
    body: '매출장려금 없음 (식자재쿡 마진으로 파는 상품)',
    example: '보통 프랜차이즈 PB · 식자재쿡 PB',
  },
] as const;
