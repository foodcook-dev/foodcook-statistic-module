// 화면에 보이는 말을 한 곳에 모은다
import type { Tone } from '@foodcook/ui';
import type { Deductions, Flag } from '../types';
import { APP_FEE_RATE, SALES_INCENTIVE_RATE } from './rules';

export const NAV = [
  { to: '/a', label: '시안 A · 한 화면' },
  { to: '/b', label: '시안 B · 탭 3개' },
] as const;

/** 위 막대 맨 아래 줄 — 정산 구조를 모르는 직원을 정산 백과사전(guide.html)으로 보낸다(새 탭) */
export const GUIDE_LINK = {
  question: '정산 구조를 모르겠다면?',
  label: '정산 백과사전 보기',
  href: `${import.meta.env.BASE_URL}guide.html#/`,
};

/** 빠지는 돈 이름 — 워터폴 · 영수증 · 표가 같은 순서로 쓴다 */
export const DEDUCTION_LABEL: Record<keyof Deductions, string> = {
  app: `앱 사용료 ${APP_FEE_RATE}%`,
  logistics: '물류수수료',
  hq: '본사 지급액',
  salesIncentive: `정성유통 장려금 ${SALES_INCENTIVE_RATE}%(허대표)`,
  trunk: '간선비',
};
/** 차트 축처럼 좁은 곳에 쓰는 짧은 이름 */
export const DEDUCTION_SHORT: Record<keyof Deductions, string> = {
  app: '앱 사용료',
  logistics: '물류',
  hq: '본사 지급액',
  salesIncentive: '정성유통 장려금',
  trunk: '간선비',
};
export const DEDUCTION_KEYS = Object.keys(DEDUCTION_LABEL) as (keyof Deductions)[];

/** 상태 표시 — 합계에서 빠지는 것은 exclude */
/** 칩 색 — cook-ui 톤 + 이 대시보드에서 더한 색(보라 · 청록, styles.css 의 chip-*) */
export type FlagTone = Tone | 'violet' | 'teal';

export const FLAG: Record<
  Flag,
  { label: string; tone: FlagTone; help: string; exclude?: boolean }
> = {
  cost_missing: {
    label: 'SCM 확인 필요',
    tone: 'error',
    help: '매입가가 없어 마진을 계산할 수 없습니다. SCM 에 기준매입단가 입력을 요청해야 합니다.',
    exclude: true,
  },
  zero_price: {
    label: '판매가 0원',
    tone: 'warning',
    help: '견적서 판매가가 0원입니다(부막 0원 소스 등). 별도 규칙이 필요해 합계에서 뺍니다.',
    exclude: true,
  },
  special: {
    label: '별도 규칙',
    tone: 'warning',
    help: '수국칼 유니폼은 판매액을 수국칼에 돌려주는 상품이라 합계에서 뺍니다.',
    exclude: true,
  },
  non_janghan: {
    label: '장한 외',
    tone: 'neutral',
    help: '싱싱 · 수랑 등 장한유통이 아닌 파트너사 상품입니다. 기본으로 뺍니다.',
    exclude: true,
  },
  loss: { label: '손해 판매', tone: 'error', help: '공제와 매입가를 빼면 1개당 마이너스입니다.' },
  not_in_quote: {
    label: '견적서에 없는 상품',
    tone: 'info',
    help: '매장 견적서에 없는 상품을 산 경우입니다. 판매가는 12월 평균 판매단가를 씁니다.',
  },
  bundle: {
    label: '묶음상품',
    tone: 'brand',
    help: 'BOX · 묶음 상품입니다. ERP 매입가가 낱개 값이거나 비어 있어 낱개 매입가 × 묶음수량으로 계산했습니다.',
  },
  cost_fallback: {
    label: '매입가 기록 없음',
    tone: 'pending',
    help: '주문할 때 매입가가 기록되지 않은 수량은 지금 견적서 매입가로 계산했습니다. 그 사이 매입가가 바뀌었으면 순마진이 조금 다를 수 있습니다(닭 · 야채가 많습니다).',
  },
  cost_estimate: {
    label: '매입가 추정',
    tone: 'pending',
    help: '야채는 시세라 판매가가 크게 바뀌는데 주문할 때 매입가가 대부분 기록되지 않습니다. 기록이 없는 주문은 판매가의 85%(마진 15%)를 매입가로 잡았습니다. 12월에 매입가 기록이 한 번도 없는 야채(두부 · 판묵 · 단호박 등)도 SCM 매입가를 받기 전까지 우선 같은 방식으로 잡았습니다. 예) 포찹상추를 11,900원에 판 날 → 매입가 10,115원',
  },
  cost_override: {
    label: '정산가 지정',
    tone: 'violet',
    help: 'ERP 매입가 대신 따로 정한 원가로 계산한 상품입니다. 예) 속리산김치는 실제 30,000원이지만 안주일체 본사에는 36,000원으로 보여 줍니다. 상품을 눌러 근거를 볼 수 있습니다.',
  },
  cost_input: {
    label: '원가 입력 필요',
    tone: 'error',
    help: '실제 원가를 계산할 값(원물값 · 손질비 · 나온 개수)이 아직 없어 합계에서 뺐습니다. 값을 받으면 원가 보정 설정에 넣습니다.',
    exclude: true,
  },
  trunk: {
    label: '간선 있음',
    tone: 'teal',
    help: '12호차(간선)로 멀리 있는 매장(경기 · 경북)에 보낸 판매가 있습니다. 기간 합계에서 간선비를 뺍니다.',
  },
};

/** 간선 · 원가 보정 용어 — 툴팁은 "무엇인지 + 숫자 예시" */
export const TERM = {
  trunk: {
    label: '간선비',
    help: '멀리 있는 매장(경기 · 경북)으로 보낼 때 드는 운송비입니다. 12월 기준 간선으로 보낸 물건값의 경기 13.5% · 경북 11.8% 입니다. 예) 경기 매장에 100만 원어치 보내면 135,000원',
  },
  trunkFixed: {
    label: '트럭비',
    help: '장한 창고에서 대구센터까지 가는 트럭 값입니다(1번 495,000원). 12월에 15번 가서 7,425,000원이 들었고, 간선으로 보낸 물건값 1억 2,761만 원으로 나누면 물건값의 5.8% 입니다. 예) 100만 원어치 보내면 트럭비 58,000원',
  },
  trunkRegional: {
    label: '간선업체 운송비',
    help: '대구센터에서 매장까지 배송하는 간선업체가 가져가는 돈입니다. 물건값의 경기 7.7% · 경북 6%(부가세 포함). 예) 경기 매장에 100만 원어치 보내면 77,000원',
  },
  trunkStore: {
    label: '간선 매장',
    help: '12호차(간선)로 배송된 주문이 있는 매장입니다. 장한 · 장한 야채 상품만 셉니다.',
  },
  exclusive: {
    label: '전용상품(본사 정산)',
    help: 'ERP 에는 일반 상품이지만 실제로는 그 브랜드 전용으로 정산하는 상품입니다. 본사 지급액 = 판매금액 − 본사에 보여 주는 매입가 − 판매금액 × 장한 마진%',
  },
  settle: {
    label: '본사에 보여 주는 매입가',
    help: '본사 정산 때 쓰는 매입가입니다. 실제 매입가와 다를 수 있습니다. 예) 속리산김치는 실제 30,000원, 본사에는 36,000원 → 1개당 6,000원이 장한에 더 남습니다.',
  },
  actualYield: {
    label: '실제 원가(손질비 포함)',
    help: '원물값과 손질비를 합쳐 나온 개수로 나눈 1개 값입니다. 예) 오징어 20kg 400,000원 + 손질비 100,000원 ÷ 50봉 = 1봉 10,000원 (예시 숫자)',
  },
} as const;

export const STORE_TYPE_LABEL = {
  franchise: '가맹',
  direct: '직영',
  unknown: '매장 구분 없음',
} as const;

export const COST_SOURCE_LABEL: Record<string, string> = {
  standard: '기준 매입단가',
  latest: '최근 매입단가',
  // 매장 견적서에 없는 상품 — 단가표에 줄이 없어 그 주문들의 실제 매입가를 쓴다
  order_avg: '실제 매입가(주문 시점)',
  veg_estimate: '야채 추정(12월 평균 판매가 × 85%)',
  bundle: '낱개 매입가 × 묶음수량',
  none: '없음',
};

/** 유의사항 — docs/장한마진-대시보드-기준.md 요약 */
export const NOTICES = [
  `앱 사용료는 장한유통 ${APP_FEE_RATE}% 로 계산합니다(브랜드쿡 · 식자재쿡 주문 모두). ERP 에는 '주식회사 장한유통' 3.3% 로 저장돼 있지만 실제 정산 기준을 따릅니다.`,
  '싱싱닭고기 · 수랑푸드 · 유나팩 등 장한유통이 아닌 파트너사 판매는 기본으로 뺍니다. 필터에서 "장한 외 포함"을 켜면 표에서 볼 수 있습니다(합계에는 넣지 않습니다).',
  '물류수수료는 가맹점 주문에만 붙습니다. 김치찜이최고야는 울산본점만 직영입니다.',
  '장한이 들고 가는 돈만 셉니다. 프랜차이즈 매출장려금은 식자재쿡이 본사에 내는 돈이라 장한 마진에서 빼지 않습니다(정성유통 브랜드의 본사 지급액은 장한이 바로 내므로 뺍니다).',
  '김치찜이최고야 삼겹(스페인산)은 장한이 내는 물류수수료입니다. ERP 에는 매출장려금(건당)으로도 들어 있어 물류수수료로 한 번만 뺍니다.',
  `정성유통 장려금은 정성유통 브랜드 전체 매출에서 부가세를 빼고(과세 ÷ 1.1) ${SALES_INCENTIVE_RATE}% 를 곱합니다.`,
  "정성유통 브랜드의 PB / NB 는 ERP 상품 타입으로 나눴습니다('전용' = PB, 나머지 = NB — 추정).",
  '7일 · 12월 합계는 실제 판매금액 − 환불(부분환불 생성일 기준)로 계산합니다. 1개당 마진은 지금 견적서 판매가 기준입니다.',
  '묶음상품(BOX 등)은 ERP 매입가가 낱개 1개 값이거나 비어 있어, 낱개 기준매입단가 × 묶음수량으로 다시 계산했습니다(주문 시점 매입가도 같은 값으로 바꿨습니다).',
  '간선(12호차)으로 보낸 물건은 운송비(간선비)를 뺍니다. 12월 기준 물건값의 경기 13.5% · 경북 11.8% 입니다(트럭비 5.8% + 간선업체 7.7% · 6%). 1개당 마진에는 넣지 않고 「12월」 순마진에서만 뺍니다.',
  '속리산김치 · 포클랜드오징어(안주일체)는 ERP 에 일반 상품으로 들어 있지만 전용상품으로 정산합니다. 원가와 본사에 보여 주는 매입가는 따로 정한 값을 씁니다.',
  '12-02 배송 예정이던 서울신길부막 · 서울화곡부막 등 주문 5건(620,670원)은 당일 임시상품으로 밀어넣은 주문을 12-21 에 취소해 배송준비중으로 남은 특이 건이라 판매 · 매입 · 간선에서 모두 뺐습니다.',
  '야채(장한유통(야채))는 시세라 주문할 때 매입가가 기록되지 않은 주문은 판매가의 85%(마진 15%)를 매입가로 잡습니다(「매입가 추정」). 12월에 매입가 기록이 한 번도 없는 야채 상품도 SCM 매입가를 받기 전까지 우선 임의로 같은 방식으로 잡습니다.',
  '매입가가 없는 상품은 마진 합계에서 빠집니다(닭은 매입을 잘 잡지 않습니다). "확인 필요"에 SCM 요청 목록이 있습니다.',
  '원천은 ERP 재현 DB(실서버 백업 복원본) 추출 자료입니다. 앱 주문만 들어 있고 배민 등 외부 주문은 없습니다.',
];

/** 주문 앱 뱃지 색 — 브랜드쿡 연한 초록(success) · 식자재쿡 연한 primary(brand-tint) */
export const ORDER_APP_CLASS: Record<string, string> = {
  브랜드쿡: 'bg-success-bg text-success-fg',
  식자재쿡: 'bg-brand-tint text-fg-brand-strong',
};

/** 품목별 표 「표시」 필터 — 노션 다중 선택 필터처럼 */
export const FLAG_FILTER = {
  button: '표시',
  panel: '표시로 거르기',
  modeLabel: '거르는 방법',
  any: '하나라도 붙은 상품',
  none: '붙지 않은 상품',
  anyShort: '표시 있음:',
  noneShort: '표시 없음:',
  clear: '모두 풀기',
  result: (shown: number, total: number) => `${total}개 중 ${shown}개`,
} as const;
