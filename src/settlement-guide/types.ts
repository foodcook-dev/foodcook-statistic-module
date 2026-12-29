// 정산 백과사전 타입 — 노션 「견적서 대시보드 정리」를 옮긴 정적 데이터의 모양

/** 용어 하나 — 용어 사전 · 검색 */
export interface Term {
  id: string;
  word: string;
  /** 같은 뜻의 다른 이름 — 검색에도 쓴다 */
  aka?: string[];
  /** 한 줄 뜻 */
  meaning: string;
  /** 예시 한 줄 */
  example?: string;
}

/** 파트너사 정산 */
export interface Partner {
  id: 'surang' | 'singsing' | 'janghan';
  name: string;
  /** 한 줄 요약 */
  summary: string;
  /** 앱 수수료 */
  fees: { label: string; rate: number }[];
  /** 정산 공식 한 줄 */
  formula: string;
  /** 꼭 알아둘 점 */
  points: string[];
  /** 이 파트너사와 이어진 프랜차이즈(브랜드 검색 키) */
  brands?: string[];
}

/** 매출장려금 지급 기준 */
export type PayBasis = 'per_unit' | 'rate' | 'excluded';

/** 매출장려금 품목 하나 */
export interface IncentiveItem {
  name: string;
  /** 상품번호 — 모르면 비움 */
  productNo?: string;
  basis: PayBasis;
  /** 건당지급 금액(원) */
  amount?: number;
  /** 요율지급 % */
  rate?: number;
}

/** 프랜차이즈 매출장려금 */
export interface FranchiseIncentive {
  id: string;
  /** 브랜드 이름 — 여러 브랜드가 같은 조건이면 names 에 모두 */
  names: string[];
  /** 기본요율 — 견적서가 여럿이면 줄마다 */
  baseRates: { label?: string; rate: number }[];
  items: IncentiveItem[];
  /** 특이사항 */
  notes: string[];
  /** 기본요율 대신 따로 관리하는 예외 브랜드 */
  exception?: boolean;
}

/** 정성유통 브랜드 정산 예시 */
export interface PbExample {
  item: string;
  qty: number;
  unitPrice: number;
  unitCost: number;
}

/** 장한유통(정성유통) 브랜드 */
export interface JangsungBrand {
  id: string;
  name: string;
  /** NB(범용) 상품 본사 지급 % — 없으면 null */
  nbRate: number | null;
  /** PB(전용) 상품 장한유통 마진 % — 없으면 null */
  pbMargin: number | null;
  /** 시작 월(YYYY-MM) — 예전부터면 비움 */
  since?: string;
  example?: PbExample;
  notes: string[];
}
