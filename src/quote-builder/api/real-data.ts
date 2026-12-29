// 실데이터 견적서 — scripts/build-quote-mock.py 가 cook-replay 엑셀로 만든 mock/*.json 을 읽는다.
// mock/*.json 은 사내 실데이터라 git 에 올리지 않는다(파일로 전달). 없으면 빈 객체가 되어 빌드가 깨지지 않고
// 기존 목업(src/mock/estimate_321.json)으로 대체된다 — 화면은 REAL_DATA_MISSING 으로 안내 배너를 띄운다.
//
// quote.html 은 dist/ 에 같이 묶이고 dist/ 는 gh-pages(공개)로 배포될 수 있다.
// 그래서 실데이터는 개발 서버(yarn dev)에서만 읽고, 프로덕션 빌드에는 넣지 않는다.
// 꼭 빌드에 넣어야 하면 `vite build --mode quote-real` 로 묶는다(배포 금지).
import type { EstimateSummary, ProductType } from '../types';

/** estimate-lines/<id>.json 한 줄 — 엑셀 「견적 상품」 그대로(비고 · 계산 열 제외) */
export interface RawLine {
  productId: number;
  name: string;
  /** 계약상품명 — 없으면 '' */
  contractedName: string;
  category: string;
  productType: ProductType;
  /** 전용카테고리 */
  exclusiveCategory: boolean;
  /** 기본판매가(원) */
  listPrice: number;
  /** 기준매입단가(원) — 0 은 없음 */
  masterPurchase: number;
  /** 최근매입단가(원) — 0 은 없음 */
  recentPurchase: number;
  /** 견적특별가(원) — 0 은 특별가 없음. 마진율 · 할인율 줄은 서버가 계산해 둔 값 */
  specialPrice: number;
  priceMethod: '마진율' | '할인율' | '직접입력' | '특별가없음';
  /** 고정마진율(%) */
  marginRate: number;
  /** 고정할인율(%) */
  discountRate: number;
  /** 할인제외 */
  noDiscount: boolean;
  hidden: boolean;
  /** 계약특별가(원) — 계약 완료된 견적서만 */
  contractPrice: number | null;
  /** 계약상품반영 */
  contractApplied: boolean;
}

export interface RawCategoryDiscount {
  estimateId: number;
  partner: string;
  category: string;
  /** 임시사업자 — '' 이면 카테고리 전체 */
  tempCompany: string;
  /** 음수는 가산(기본가보다 비싸게) */
  rate: number;
  kind: '할인' | '가산';
}

export interface RealDataInfo {
  source: string;
  baseAt: string;
  estimates: number;
  lines: number;
  discounts: number;
}

type Loader<T> = () => Promise<{ default: T }>;
type Globs = {
  estimates: Record<string, Loader<EstimateSummary[]>>;
  discounts: Record<string, Loader<RawCategoryDiscount[]>>;
  info: Record<string, Loader<RealDataInfo>>;
  lines: Record<string, Loader<RawLine[]>>;
};

// import.meta.env.DEV · MODE 는 빌드 때 상수로 바뀌어 프로덕션 빌드에서는 아래 glob 이 통째로 빠진다
// (try 안에 두면 rollup 이 빼지 못해 밖에 둔다). tsx(scripts/check-quote-calc.ts)에는 import.meta.env 가 없어 ?. 로 읽는다.
const ENABLED = !!(import.meta.env?.DEV || import.meta.env?.MODE === 'quote-real');

function globs(): Globs {
  if (!ENABLED) return { estimates: {}, discounts: {}, info: {}, lines: {} };
  return {
    estimates: import.meta.glob<{ default: EstimateSummary[] }>('../mock/estimates.json'),
    discounts: import.meta.glob<{ default: RawCategoryDiscount[] }>(
      '../mock/category-discounts.json',
    ),
    info: import.meta.glob<{ default: RealDataInfo }>('../mock/info.json'),
    lines: import.meta.glob<{ default: RawLine[] }>('../mock/estimate-lines/*.json'),
  };
}

const G = globs();
const first = <T>(r: Record<string, T>): T | undefined => Object.values(r)[0];

/** 실데이터 JSON 이 없어 기존 목업(견적서 #321 하나)으로 대체 중인지 — 안내 배너용 */
export const REAL_DATA_MISSING = !first(G.estimates);

const once = <T>(fn: () => Promise<T>) => {
  let p: Promise<T> | undefined;
  return () => (p ??= fn());
};

/** 견적서 목록 — 없으면 null */
export const loadRealEstimates = once(async (): Promise<EstimateSummary[] | null> => {
  const l = first(G.estimates);
  return l ? (await l()).default : null;
});

/** 카테고리 할인 전체 — 없으면 [] */
export const loadRealDiscounts = once(async (): Promise<RawCategoryDiscount[]> => {
  const l = first(G.discounts);
  return l ? (await l()).default : [];
});

/** 만든 엑셀 · 데이터 기준 시각 — 없으면 null */
export const loadRealDataInfo = once(async (): Promise<RealDataInfo | null> => {
  const l = first(G.info);
  return l ? (await l()).default : null;
});

/** 견적서 하나의 상품 줄 — 파일이 없으면(상품 0개 견적서 포함) [] */
export async function loadRealLines(estimateId: number): Promise<RawLine[]> {
  const l = G.lines[`../mock/estimate-lines/${estimateId}.json`];
  return l ? (await l()).default : [];
}
