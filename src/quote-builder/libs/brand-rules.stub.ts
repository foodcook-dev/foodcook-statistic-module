// 브랜드 정산 규칙 — 임시 stub. 직원1이 src/settlement-guide/libs/brand-rules.ts 를 만들면
// 이 파일을 지우고 import 를 `@/settlement-guide/libs/brand-rules` 로 바꾼다(타입 · 함수 이름은 계약 그대로).
// 데이터는 정산 백과사전(src/settlement-guide/config/*)에서 4개 브랜드만 손으로 옮겼다 — 정답은 백과사전이다.
//   안주일체 #277 · 한다솥 #295 → jangsung-pb.ts / 김치찜이최고야 #16 → incentives.ts · partners.ts(LOGISTICS_RULES)
//   현풍닭칼국수 #11 → incentives.ts
// 백과사전 데이터를 import 하지 않는 이유: 계약 밖 import 를 만들지 않기로 해서(지시서 2 — 할 일 5).

export interface RuleItem {
  productNo: string;
  name: string;
  amount?: number;
  rate?: number;
}
export interface BrandRuleSummary {
  brand: string;
  logistics: null | { target: string; where: string; items: RuleItem[]; notes: string[] };
  incentive: null | {
    baseRate: number;
    payDay: number;
    perUnit: RuleItem[];
    ratePay: RuleItem[];
    excluded: RuleItem[];
    notes: string[];
  };
  jangsung: null | {
    pbMargin: number | null;
    nbRate: number | null;
    nbRateOverrides: RuleItem[];
    notes: string[];
  };
  guidePath: { logistics?: string; incentive?: string; jangsung?: string };
}
export type LineTagKind =
  | 'logistics'
  | 'incentive-base'
  | 'incentive-unit'
  | 'incentive-rate'
  | 'incentive-excluded'
  | 'jangsung-pb'
  | 'jangsung-nb';
export interface LineRuleTag {
  kind: LineTagKind;
  label: string;
  help: string;
  amount?: number;
  rate?: number;
}

/* ───────── 손으로 옮긴 백과사전 데이터(2026년 12월 기준) ───────── */

const PAY_DAY = 25;

/** 브랜드 공통 매출제외 — 식자재쿡 PB · 식용유 16종(incentives.ts COOK_PB_EXCLUDED) */
const COOK_PB_EXCLUDED: RuleItem[] = [
  { productNo: '2065', name: '[파격특가] 식자재쿡 콩식용유(100%) 18L 말' },
  { productNo: '1560', name: '식자재쿡 계란(대란) 30구 판' },
  { productNo: '2474', name: '식자재쿡 계란(중란) 30구 판' },
  { productNo: '661', name: '식자재쿡 락스 13L 말' },
  { productNo: '2805', name: '식자재쿡 메뚜기쌀 20kg 포대 보통등급' },
  { productNo: '673', name: '식자재쿡 친환경퐁퐁 13kg 말' },
  { productNo: '176', name: '식자재쿡 메뚜기쌀 20kg 포대 상등급' },
  { productNo: '1666', name: '식자재쿡 계란(특란) 30구 판' },
  { productNo: '672', name: '식자재쿡 식기세척기린스 20kg 말' },
  { productNo: '671', name: '식자재쿡 식기세척기세제 20kg 말' },
  { productNo: '4447', name: '동원 식용유 18L 말' },
  { productNo: '4394', name: '롯데 식용유 18L 말' },
  { productNo: '4931', name: '대상 쉐프원식용유 18L 말' },
  { productNo: '4928', name: '오뚜기 식용유(초록) 18L 말' },
  { productNo: '9812', name: '(5판묶음) 식자재쿡 계란(대란) 30구' },
  { productNo: '9811', name: '(5판묶음) 식자재쿡 계란(특란) 30구' },
];

/** 닭칼국수 공통 매출제외 — 손질 · 원물배추 6종 */
const CABBAGE_EXCLUDED: RuleItem[] = [
  { productNo: '2549', name: '손질배추 11kg내외(52) 5입 특 국내산' },
  { productNo: '4995', name: '손질배추 55사이즈 5입 특 국내산' },
  { productNo: '2551', name: '손질배추 2.5kg내외(52) 포기 특 국내산' },
  { productNo: '3115', name: '특대 손질배추(55/5입/통/15kg내외)' },
  { productNo: '3776', name: '원물배추 52 3입 특 국내산' },
  { productNo: '2636', name: '상 손질배추(52/5입/통/8.5kg내외)' },
];

const HYUNPUNG_RATE: RuleItem[] = [
  ['4445', '싱싱 / 오리슬라이스 1kg 국내산'],
  ['3897', '싱싱 / 수국칼 삼계 55-66호 마리 (국내산)'],
  ['3857', '싱싱 / 냉동닭다리정육(브라질산) 2kg'],
  ['2807', '싱싱 / 14호 온마리 (국내산)'],
  ['2806', '싱싱 / 14호 찜닭용 23각'],
  ['2671', '싱싱 / 다리뼈 kg (국내산)'],
  ['2670', '싱싱 / 몸통뼈 kg (국내산)'],
  ['2660', '싱싱 / 11호 온마리 (국내산)'],
  ['2659', '싱싱 / 노계 (국내산)'],
  ['2652', '싱싱 / 11호 찜닭용 23각 마리 (국내산)'],
  ['2651', '싱싱 / 삼계 55-66호 마리 (국내산)'],
  ['2650', '싱싱 / 냉장박피닭가슴살 kg (국내산)'],
  ['2649', '싱싱 / 냉장닭다리살 kg (국내산)'],
  ['2653', '싱싱 / 닭뼈 kg (국내산)'],
].map(([productNo, name]) => ({ productNo, name, rate: 2 }));

const RULES: (BrandRuleSummary & { match: string[] })[] = [
  {
    brand: '안주일체',
    match: ['안주일체'],
    logistics: null,
    incentive: null,
    jangsung: {
      pbMargin: 7,
      nbRate: 3,
      nbRateOverrides: [],
      notes: [
        '사계절실비식당 양정점 견적서에도 안주일체 전용상품이 있습니다. 안주일체 정산 때 이 전용상품 금액만 함께 정산합니다.',
        '속리산김치 · 포클랜드 오징어는 ERP 에 일반 상품으로 들어 있지만 전용상품으로 정산합니다.',
        '스지는 운송비(약 18만 원)가 매입가에 들어가 있지 않습니다.',
      ],
    },
    guidePath: { jangsung: '/jangsung?brand=anju' },
  },
  {
    brand: '한다솥',
    match: ['한다솥'],
    logistics: null,
    incentive: null,
    jangsung: {
      pbMargin: 10,
      nbRate: 3,
      // 백과사전에는 아직 없다 — 2026-12-29 수기 정산 리스트 대조 결과(범용 시트 별도 요율). 직원1 구현 때 확인
      nbRateOverrides: [
        { productNo: '10337', name: '한다솥 삼치(국내산) 10kg BOX', rate: 8 },
        { productNo: '10329', name: '한다솥 갈치(세네갈) 10kg BOX', rate: 8 },
        { productNo: '10347', name: '한다솥 임연수(러시아) 5kg BOX', rate: 8 },
        { productNo: '10488', name: '코호연어살(탈피)(칠레산) 10kg BOX', rate: 8 },
        { productNo: '10505', name: '자반고등어(노르웨이)(20손중) 12.5kg BOX', rate: 5 },
      ],
      notes: ['생선류 일부는 3%도 PB 공식도 아닌 별도 요율입니다(수기 정산 리스트 기준).'],
    },
    guidePath: { jangsung: '/jangsung?brand=handasot' },
  },
  {
    brand: '김치찜이최고야',
    match: ['김치찜이최고야'],
    logistics: {
      target: '삼겹 1.6cm찜 5kg 스페인산',
      where: '가맹점 주문만(직영점 제외)',
      items: [
        { productNo: '10093', name: '김치찜이최고야 삼겹 1.6cm찜 5kg EA 스페인', amount: 3370 },
      ],
      notes: [
        '삼겹은 물류수수료 성격이지만 매출장려금의 건당지급(3,370원)으로 지급합니다. 삼겹의 수수료는 장한유통에서 받기 때문입니다.',
      ],
    },
    incentive: {
      baseRate: 3,
      payDay: PAY_DAY,
      perUnit: [
        { productNo: '10093', name: '김치찜이최고야 삼겹 1.6cm찜 5kg EA 스페인', amount: 3370 },
      ],
      ratePay: [],
      excluded: COOK_PB_EXCLUDED,
      notes: ['식자재쿡 PB · 식용유 16종은 매출제외입니다.'],
    },
    jangsung: null,
    guidePath: { logistics: '/partners?p=janghan', incentive: '/incentive?id=kimchijjim' },
  },
  {
    brand: '현풍 닭칼국수',
    match: ['현풍닭칼국수'],
    logistics: null,
    incentive: {
      baseRate: 3,
      payDay: PAY_DAY,
      perUnit: [],
      ratePay: HYUNPUNG_RATE,
      excluded: [
        ...CABBAGE_EXCLUDED,
        { productNo: '2937', name: '[현풍전용상품]특대 손질배추(55/5입/15kg내외)' },
        { productNo: '2635', name: '[현풍전용상품]상 손질배추(52/5입/8.5kg내외)' },
        { productNo: '2548', name: '[현풍전용상품]손질배추 11kg내외(52) 5입 특 국내산' },
        ...COOK_PB_EXCLUDED,
      ],
      notes: [
        '싱싱 닭 상품 14종은 기본요율 3% 대신 2%로 지급합니다.',
        '손질배추 9종(현풍 전용 3종 포함)과 식자재쿡 PB · 식용유 16종은 매출제외입니다.',
      ],
    },
    jangsung: null,
    guidePath: { incentive: '/incentive?id=hyunpung' },
  },
];

const norm = (s: string) => s.replace(/\s+/g, '');

/** 견적서의 프랜차이즈 이름으로 규칙 찾기 — 없으면 null(백과사전에 등록 안 된 브랜드) */
export function brandRulesForQuote(franchise: string, quoteId: number): BrandRuleSummary | null {
  void quoteId; // stub 은 이름으로만 찾는다(실구현은 견적서 id 예외 — 사계절실비식당 양정점 등)
  const f = norm(franchise);
  const hit = RULES.find((r) => r.match.some((m) => f.includes(norm(m))));
  if (!hit) return null;
  const { match, ...rest } = hit;
  void match;
  return rest;
}

const won = (v: number) => `${v.toLocaleString('ko-KR')}원`;
const find = (list: RuleItem[], productId: number) =>
  list.find((i) => i.productNo === String(productId));

/** 견적서 한 줄에 붙는 규칙 — 물류수수료 · 매출장려금 · 정성 브랜드 순 */
export function lineRuleTags(
  rules: BrandRuleSummary | null,
  productId: number,
  productType?: '기본' | '범용' | '전용',
): LineRuleTag[] {
  if (!rules) return [];
  const out: LineRuleTag[] = [];
  const lg = rules.logistics && find(rules.logistics.items, productId);
  if (lg)
    out.push({
      kind: 'logistics',
      label: lg.amount != null ? `물류수수료 ${won(lg.amount)}` : `물류수수료 ${lg.rate}%`,
      help: `${rules.logistics!.where} 1개마다 ${lg.amount != null ? `${won(lg.amount)}을` : `매출의 ${lg.rate}%를`} 본사에 돌려줍니다.`,
      amount: lg.amount,
      rate: lg.rate,
    });
  const ic = rules.incentive;
  if (ic) {
    const ex = find(ic.excluded, productId);
    const unit = find(ic.perUnit, productId);
    const rate = find(ic.ratePay, productId);
    if (ex)
      out.push({
        kind: 'incentive-excluded',
        label: '매출제외',
        help: '매출장려금을 아예 지급하지 않는 상품입니다.',
      });
    else if (unit)
      out.push({
        kind: 'incentive-unit',
        label: `건당 ${won(unit.amount ?? 0)}`,
        help: `상품이 한 개 나갈 때마다 ${won(unit.amount ?? 0)}을 지급합니다. 기본요율 ${ic.baseRate}% 계산에서는 뺍니다.`,
        amount: unit.amount,
      });
    else if (rate)
      out.push({
        kind: 'incentive-rate',
        label: `장려금 ${rate.rate}%`,
        help: `기본요율 ${ic.baseRate}% 대신 ${rate.rate}%로 지급합니다. 예) 10만 원 팔면 ${won(((rate.rate ?? 0) * 100000) / 100)}`,
        rate: rate.rate,
      });
    else if (productType !== '전용' && ic.baseRate > 0)
      out.push({
        kind: 'incentive-base',
        label: `장려금 ${ic.baseRate}%`,
        help: `기본요율 ${ic.baseRate}%로 지급합니다. 예) 10만 원 팔면 ${won(ic.baseRate * 1000)}`,
        rate: ic.baseRate,
      });
  }
  const js = rules.jangsung;
  if (js) {
    const over = find(js.nbRateOverrides, productId);
    if (over)
      out.push({
        kind: 'jangsung-nb',
        label: `NB ${over.rate}%`,
        help: `수기 정산 리스트의 별도 요율입니다. 판매금액의 ${over.rate}%를 본사에 지급합니다.`,
        rate: over.rate,
      });
    else if (productType === '전용' && js.pbMargin != null)
      out.push({
        kind: 'jangsung-pb',
        label: `장한 몫 ${js.pbMargin}%`,
        help: `장한유통이 판매가의 ${js.pbMargin}%를 떼고, 매입가를 뺀 나머지를 본사에 정산합니다.`,
        rate: js.pbMargin,
      });
    else if (productType !== '전용' && js.nbRate != null)
      out.push({
        kind: 'jangsung-nb',
        label: `NB ${js.nbRate}%`,
        help: `NB(범용) 상품은 판매금액의 ${js.nbRate}%를 본사에 지급합니다. 예) 10만 원 팔면 ${won(js.nbRate * 1000)}`,
        rate: js.nbRate,
      });
  }
  return out;
}

/** 정성 브랜드 PB 나누기 — 장한 몫 = 판매가 × 마진%(원 단위 반올림), 본사 = 판매가 − 매입 − 장한 몫 */
export function jangsungPbSplit(price: number, cost: number, pbMargin: number) {
  const jangsung = Math.round((price * pbMargin) / 100);
  return { cost, jangsung, hq: price - cost - jangsung };
}
