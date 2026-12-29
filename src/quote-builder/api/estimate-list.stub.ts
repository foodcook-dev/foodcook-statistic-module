// 임시(stub) — 견적서 목록 화면 작업용. 직원1 의 실데이터 API(listEstimates)가 오면 이 파일을 지우고
// import 를 '../api/mock-api' · '../types' 로 바꾼다. 견적서 목록 관련 import 는 이 파일 한 곳에서만 한다.
// #321(에스에이치)만 실제 목데이터로 열리고, 나머지는 가짜 행이라 누르면 "찾을 수 없음"이 뜬다.

/* ───────── 데이터 계약(직원1 이 types.ts 에 넣을 모양 그대로) ───────── */

export type EstimateStatus =
  | '계약-적용중'
  | '계약-시작전'
  | '계약-기간만료'
  | '계약-종료일없음'
  | '견적중(미계약)'
  | '취소';
export type ProductType = '기본' | '범용' | '전용';
export interface EstimateSummary {
  id: number;
  franchise: string;
  franchiseId: number;
  contractType: string;
  status: EstimateStatus;
  estimatedAt: string;
  startDate: string | null;
  endDate: string | null;
  minOrder: number;
  lineCount: number;
  typeCounts: Record<ProductType, number>;
  marginSetCount: number;
  discountSetCount: number;
  hiddenCount: number;
  noDiscountCount: number;
  avgDiscountRate: number | null;
  partners: string[];
  storeCount: number;
}

/* ───────── 가짜 데이터 ───────── */

// 늘 같은 값이 나오는 난수(화면을 다시 열어도 같은 표)
let seed = 20261229;
const rand = () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};
const pick = <T>(xs: readonly T[]) => xs[Math.floor(rand() * xs.length)];
const int = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1));
const day = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (s: string, n: number) => {
  const d = new Date(`${s}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return day(d);
};

const NAMES = ['한결', '온새미', '다온', '가람', '누리', '도담', '라온', '미르', '바름', '새봄'];
const KINDS = ['치킨', '분식', '피자', '국밥', '카페', '족발', '돈까스', '짬뽕'];
const PARTNERS = ['[예시] 판매파트너A', '[예시] 판매파트너B', '[예시] 판매파트너C'];
const STATUSES: EstimateStatus[] = [
  '계약-적용중',
  '계약-적용중',
  '계약-적용중',
  '계약-적용중',
  '계약-적용중',
  '계약-시작전',
  '계약-기간만료',
  '계약-종료일없음',
  '견적중(미계약)',
  '견적중(미계약)',
  '취소',
];
const TODAY = '2026-12-29';

function fakeRow(i: number): EstimateSummary {
  const status = pick(STATUSES);
  const estimatedAt = addDays(TODAY, -int(5, 900));
  let startDate: string | null = addDays(estimatedAt, int(0, 30));
  let endDate: string | null = addDays(startDate, 365 * int(1, 3));
  if (status === '계약-적용중' && endDate <= TODAY) {
    endDate = addDays(TODAY, int(20, 900));
  } else if (status === '계약-시작전') {
    startDate = addDays(TODAY, int(3, 60));
    endDate = addDays(startDate, 365 * int(1, 3));
  } else if (status === '계약-기간만료') {
    endDate = addDays(TODAY, -int(10, 300));
    if (startDate >= endDate) startDate = addDays(endDate, -365);
  } else if (status === '계약-종료일없음') {
    endDate = null;
  } else if (status === '견적중(미계약)') {
    startDate = null;
    endDate = null;
  }
  const lineCount = rand() < 0.15 ? int(150, 420) : int(8, 110);
  const exclusive = Math.round(lineCount * rand() * 0.4);
  const general = Math.round((lineCount - exclusive) * rand() * 0.6);
  const discountSetCount = rand() < 0.2 ? 0 : int(1, lineCount);
  const nPartner = rand() < 0.2 ? 0 : rand() < 0.8 ? 1 : 2;
  return {
    id: 400 + i,
    franchise: `${pick(NAMES)}${pick(KINDS)}`,
    franchiseId: 500 + i,
    contractType: rand() < 0.75 ? '장한유통' : '정성유통',
    status,
    estimatedAt,
    startDate,
    endDate,
    minOrder: pick([0, 0, 100000, 150000, 200000]),
    lineCount,
    typeCounts: { 기본: lineCount - exclusive - general, 범용: general, 전용: exclusive },
    marginSetCount: int(0, Math.floor(lineCount / 5)),
    discountSetCount,
    hiddenCount: int(0, 4),
    noDiscountCount: int(0, Math.floor(lineCount / 6)),
    avgDiscountRate: discountSetCount ? Math.round(rand() * 120) / 10 : null,
    partners: [...PARTNERS].sort(() => rand() - 0.5).slice(0, nPartner),
    storeCount: status === '견적중(미계약)' ? 0 : int(1, 140),
  };
}

// #321 은 지금 목데이터(estimate_321.json)와 같은 값 — 눌렀을 때 편집 화면이 열린다
const REAL_321: EstimateSummary = {
  id: 321,
  franchise: '에스에이치',
  franchiseId: 316,
  contractType: '장한유통',
  status: '계약-적용중',
  estimatedAt: '2026-12-04',
  startDate: '2026-12-04',
  endDate: '2029-12-04',
  minOrder: 0,
  lineCount: 24,
  typeCounts: { 기본: 18, 범용: 2, 전용: 4 },
  marginSetCount: 2,
  discountSetCount: 2,
  hiddenCount: 1,
  noDiscountCount: 1,
  avgDiscountRate: 0,
  partners: ['[예시] 판매파트너A'],
  storeCount: 12,
};

const ROWS: EstimateSummary[] = [REAL_321, ...Array.from({ length: 44 }, (_, i) => fakeRow(i))];

export function listEstimates(): Promise<EstimateSummary[]> {
  return new Promise((r) => setTimeout(() => r(ROWS.map((x) => ({ ...x }))), 150));
}
