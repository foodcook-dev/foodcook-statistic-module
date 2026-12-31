// 간선 — 멀리 있는 매장(경기 · 강원 · 경북 · 제주)으로 보내는 운송비. 장한 마진 대시보드 · 견적서가 같이 읽는다
// 장한 창고 → 대구센터(1번 495,000원) → 간선업체가 가져가 매장에 배송(매출의 %)

/** 간선 1번 보내는 비용(대구센터까지) */
export const TRUNK_TRIP_COST = 495000;

export type TrunkRegion = 'gyeongbuk' | 'gyeonggi' | 'jeju';

/** 간선업체 — rate 는 매출의 %(부가세 포함). 제주는 파레트당 따로 정한다 */
export const TRUNK_REGIONS: Record<
  TrunkRegion,
  { label: string; rate: number | null; note: string }
> = {
  gyeongbuk: { label: '경북 업체', rate: 6, note: '대구 · 경북' },
  gyeonggi: { label: '경기 업체', rate: 7.7, note: '서울 · 경기 · 인천 · 대전 · 강릉' },
  jeju: {
    label: '제주 업체',
    rate: null,
    note: '파레트당 업체가 정한 금액 — 아직 몰라 간선비 미정',
  },
};

/** 간선 매장(매장 id) → 간선업체. 매장 이름은 넣지 않는다(git 에 올라감). 2026-12 기준 수수료 있는 매장 25곳 + 수수료 없는 매장 2곳 */
export const TRUNK_STORE_REGION: Record<number, TrunkRegion> = {
  // 경북 업체 — 대구 · 경산 · 포항
  6586: 'gyeongbuk',
  7035: 'gyeongbuk',
  7454: 'gyeongbuk',
  7597: 'gyeongbuk',
  7457: 'gyeongbuk',
  7600: 'gyeongbuk',
  3674: 'gyeongbuk',
  3675: 'gyeongbuk',
  6518: 'gyeongbuk',
  // 경기 업체 — 서울 · 경기 · 인천 · 대전
  2869: 'gyeonggi',
  6808: 'gyeonggi',
  7060: 'gyeonggi',
  7426: 'gyeonggi',
  7427: 'gyeonggi',
  7429: 'gyeonggi',
  7433: 'gyeonggi',
  7434: 'gyeonggi',
  7435: 'gyeonggi',
  7458: 'gyeonggi',
  7534: 'gyeonggi',
  7599: 'gyeonggi',
  7601: 'gyeonggi',
  7602: 'gyeonggi',
  7639: 'gyeonggi',
  7640: 'gyeonggi',
  // 수수료 없는 매장(정산 대상 외) — 강릉(부들파이터)도 인터웰로지스 7.7%(2026-12-30 확인)
  7612: 'gyeonggi',
  // 제주 — 파레트당 금액을 아직 몰라 간선비 미정
  7488: 'jeju',
};

/**
 * 간선 트럭으로 가는 상품의 파트너사 — 1 장한유통(야채) · 2 주식회사 장한유통.
 * 한창미트도 간선으로 가지만 ERP 파트너사 목록에서 아직 찾지 못했다(확인 후 추가).
 * scripts/build-margin-mock.py 의 TRUNK_PARTNER_IDS 와 같게 둔다.
 */
export const TRUNK_PARTNER_IDS = [1, 2];

/** 간선업체 — 표에 없는 매장은 null(간선비 미정) */
export const trunkRegion = (storeId: number): TrunkRegion | null =>
  TRUNK_STORE_REGION[storeId] ?? null;

/** 간선업체 % — 제주(파레트당) · 표에 없는 매장은 0 으로 두고 「간선비 미정」으로 표시한다 */
export const trunkRate = (storeId: number) => {
  const region = trunkRegion(storeId);
  return region ? (TRUNK_REGIONS[region].rate ?? 0) : 0;
};

/** 간선업체 % 를 아직 모르는 매장 — 제주 · 표에 없는 매장 */
export const trunkPending = (storeId: number) => {
  const region = trunkRegion(storeId);
  return !region || TRUNK_REGIONS[region].rate == null;
};
