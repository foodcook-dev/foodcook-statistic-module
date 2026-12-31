// 장한 마진 계산 확인 — npx tsx --tsconfig tsconfig.app.json scripts/check-margin-calc.ts
// 기준: docs/장한마진-대시보드-기준.md · 목데이터: src/janghan-margin/mock (scripts/build-margin-mock.py)
import meta from '../src/janghan-margin/mock/meta.json';
import rows from '../src/janghan-margin/mock/rows.json';
import { existsSync, readFileSync } from 'node:fs';
import { TRUNK_TRIP_COST, trunkPending, trunkRate } from '../src/settlement-guide/config/trunk';
import { findProductClass } from '../src/settlement-guide/config/product-class';
import { calcTrunk, pct, truckRate, yieldCost } from '../src/settlement-guide/libs/pb-calc';
import {
  calcRow,
  mergeTrunkDays,
  rescaleTrunk,
  simpleUnit,
  sumPeriod,
} from '../src/janghan-margin/libs/margin-calc';
import type { MarginMeta, RawRow } from '../src/janghan-margin/types';

let failed = 0;
function eq(name: string, got: unknown, want: unknown) {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) failed += 1;
  console.log(
    `${ok ? '✓' : '✗'} ${name}: ${JSON.stringify(got)}${ok ? '' : ` (기대 ${JSON.stringify(want)})`}`,
  );
}

// 1. 읽는 법 예시 — 10,000원 · 매입 8,000원 · 물류 2% · 본사 지급액 1% · 정성유통 장려금 2%
const ex = simpleUnit(10000, 8000, [2, 1, 2]);
eq('예시 장한 몫', ex.share, 9500);
eq('예시 개당 마진', ex.margin, 1500);

const all = (rows as RawRow[]).map(calcRow);
const find = (
  pid: number,
  brand: string,
  pred: (r: (typeof all)[number]) => boolean = () => true,
) => all.find((r) => r.productId === pid && r.brand === brand && pred(r));

// 2. 물류수수료 — 수국칼 매운김치분말(5040) 가맹 1개당 133,600원 · 직영 0원
const kimchiF = find(5040, '수국칼', (r) => r.storeType === 'franchise');
const kimchiD = find(5040, '수국칼', (r) => r.storeType === 'direct');
if (kimchiF) eq('매운김치분말 가맹 물류수수료/개', kimchiF.unit.deductions.logistics, 133600);
if (kimchiD) eq('매운김치분말 직영 물류수수료/개', kimchiD.unit.deductions.logistics, 0);

// 3. 김치찜 삼겹(10093) — 물류수수료 3,370원만(같은 돈인 매출장려금 건당은 두 번 빼지 않음)
const pork = find(10093, '김치찜이최고야', (r) => r.storeType === 'franchise');
if (pork) {
  eq('삼겹 물류수수료/개', pork.unit.deductions.logistics, 3370);
  eq(
    '삼겹 장한 몫 = 판매가 − 앱 − 물류',
    pork.unit.share,
    pork.unit.price - pork.unit.deductions.app - 3370,
  );
}

// 3-1. 프랜차이즈 매출장려금은 식자재쿡이 내는 돈 — 장한 몫에서 빼지 않는다(밥풀떼기 기본요율 상품)
const bap = all.find(
  (r) => r.brand === '밥풀떼기' && r.counted && r.unit.price > 0 && !r.groups.includes('logistics'),
);
if (bap) {
  eq(
    `밥풀떼기 장한 몫 = 판매가 − 앱 (#${bap.productId})`,
    bap.unit.share,
    bap.unit.price - bap.unit.deductions.app,
  );
  eq(
    '밥풀떼기 계산 내역에 매출장려금 안내',
    bap.basis.some((b) => b.key === 'incentive' && b.text.includes('식자재쿡이 내는 돈')),
    true,
  );
}

// 4. 정성유통 PB — 한다솥 소불고기솥밥소스(10341) 23,500원 · 매입 5,830원 · 장한마진 10%
const handa = find(10341, '한다솥');
if (handa) {
  const u = handa.unit;
  eq('한다솥 PB 여부', handa.pbType, 'PB');
  eq('한다솥 PB 본사 지급액/개', u.deductions.hq, 23500 - 5830 - 2350);
  // 과세 상품이면 23,500 ÷ 1.1 × 2% = 427
  eq(
    '한다솥 정성유통 장려금/개',
    u.deductions.salesIncentive,
    handa.taxType === 'taxable' ? 427 : 470,
  );
  eq(
    '한다솥 개당 마진 = 장한마진 − 앱 − 정성유통 장려금',
    u.margin,
    2350 - u.deductions.app - u.deductions.salesIncentive,
  );
}

// 5. 앱 사용료 — ERP 3.3% 가 아니라 6.6%
const any =
  all.find((r) => r.partnerId === 2 && r.unit.price === 10000) ??
  all.find((r) => r.partnerId === 2)!;
eq('앱 사용료 6.6%', any.unit.deductions.app, Math.round((any.unit.price * 6.6) / 100));

// 6. 목데이터 합계 = v2 엑셀 원천 합계
const sum = (k: keyof RawRow) => (rows as RawRow[]).reduce((a, r) => a + (r[k] as number), 0);
eq('12월 판매 합계', sum('s30'), meta.totals.sales30);
eq('12월 수량 합계', sum('q30'), meta.totals.qty30);
eq('12월 환불 합계', sum('r30'), meta.totals.refund30);
eq('7일 판매 합계', sum('s7'), meta.totals.sales7);
eq('7일 환불 합계', sum('r7'), meta.totals.refund7);

// 7. 원가 보정 — 속리산김치(10034) 안주일체 48,000원 · 실제 30,000원 · 본사에 보여 주는 매입가 36,000원 · 장한 마진 7%
const kimchi = find(10034, '안주일체', (r) => r.storeType === 'unknown');
if (kimchi) {
  const u = kimchi.unit;
  eq('속리산김치 전용상품(PB)', kimchi.pbType, 'PB');
  eq('속리산김치 본사 지급액/개 = 48,000 − 36,000 − 3,360', u.deductions.hq, 8640);
  eq('속리산김치 개당 매입 = 실제 30,000', u.cost, 30000);
  eq(
    '속리산김치 개당 마진 = 장한 마진 3,360 + 차이 6,000 − 앱 − 정성유통 장려금',
    u.margin,
    3360 + 6000 - u.deductions.app - u.deductions.salesIncentive,
  );
  eq('속리산김치 12월 매입 = 30,000 × 수량', kimchi.p30.cost, 30000 * kimchi.q30);
}
// 포클랜드오징어(10151) — 수율 값이 비어 있으면 원가 입력 필요(합계 제외)
const squid = find(10151, '안주일체');
if (squid) eq('오징어 원가 입력 필요', squid.flags.includes('cost_input') && !squid.counted, true);
eq(
  '수율 원가 (400,000 + 100,000) ÷ 50',
  yieldCost({ rawCost: 400000, processingCost: 100000, units: 50 }),
  10000,
);
eq('수율 값 빠지면 null', yieldCost({ rawCost: 400000, processingCost: null, units: 50 }), null);

// 7-1. PB · NB 분류 예외(settlement-guide/config/product-class.ts — 수기 정산 리스트)
{
  // ERP 기본 → PB: 오사카멘치 참깨드레싱(10139) 11,880원 · 매입 8,580원 · 장한 마진 10%
  const sesame = find(10139, '오사카멘치');
  if (sesame) {
    eq('참깨드레싱 PB(ERP 기본)', [sesame.productType, sesame.pbType], ['기본', 'PB']);
    eq('참깨드레싱 본사 지급액/개 = 11,880 − 8,580 − 1,188', sesame.unit.deductions.hq, 2112);
  }
  // 안주일체 펼친고등어(9963) 52,040원 · 매입 42,667원 · 7% → 52,040 − 42,667 − 3,643
  const mackerel = find(9963, '안주일체', (r) => r.storeType === 'unknown');
  if (mackerel) {
    eq('펼친고등어 PB(ERP 기본)', mackerel.pbType, 'PB');
    eq('펼친고등어 본사 지급액/개', mackerel.unit.deductions.hq, 5730);
  }
  const skin = find(10314, '심야식당홍');
  if (skin) eq('심야식당홍 닭껍질 PB(ERP 기본)', skin.pbType, 'PB');
  // 한다솥 — ERP 전용 생선 3종은 NB 8%, 자반고등어 5%, 수저집 · 냅킨 · 생선박스는 NB 기본 3%
  const samchi = find(10337, '한다솥');
  if (samchi) {
    eq('삼치 NB(ERP 전용)', [samchi.productType, samchi.pbType], ['전용', 'NB']);
    eq('삼치 본사 지급액/개 = 130,000 × 8%', samchi.unit.deductions.hq, 10400);
  }
  const salmon = find(10488, '한다솥');
  if (salmon) eq('코호연어살 본사 지급액/개 = 250,000 × 8%', salmon.unit.deductions.hq, 20000);
  const saba = find(10505, '한다솥');
  if (saba) eq('자반고등어 본사 지급액/개 = 165,000 × 5%', saba.unit.deductions.hq, 8250);
  const napkin = find(10351, '한다솥');
  if (napkin) {
    eq('칵테일냅킨 NB(ERP 전용)', napkin.pbType, 'NB');
    eq('칵테일냅킨 본사 지급액/개 = 35,500 × 3%', napkin.unit.deductions.hq, 1065);
  }
  // 소불고기솥밥소스(10341)는 예외 없음 — 그대로 PB(위 4번)
  eq(
    '코호연어살 별도 요율은 한다솥만(부막 · 공통 견적서 아님)',
    [findProductClass(10488, '한다솥')?.nbRate, findProductClass(10488, '부막')],
    [8, null],
  );
}

// 8. 간선 — calcTrunk 은 495,000 × share + 매출 × %. 예) share 0.6, 경기 300만 → 297,000 + 231,000
const tA = calcTrunk({ tripCost: 495000, share: 0.6, sales: [{ amount: 3000000, rate: 7.7 }] });
eq('간선 예시 A', [tA.fixed, tA.regional], [297000, 231000]);
eq(
  '경북 6% · 경기 7.7% · 강릉 7.7% · 제주 · 모르는 매장 0%(미정)',
  [trunkRate(7454), trunkRate(7433), trunkRate(7612), trunkRate(7488), trunkRate(1)],
  [6, 7.7, 7.7, 0, 0],
);
eq(
  '간선비 미정 — 제주 · 모르는 매장',
  [trunkPending(7488), trunkPending(1), trunkPending(7612)],
  [true, true, false],
);
// 행 share 합 = 간선 나간 날 수, 간선비 합 = 495,000 × 날 수 + 매장별 % 합
const days = meta.trunk.days;
const shareSum = (rows as RawRow[]).reduce((a, r) => a + (r.tr30?.share ?? 0), 0);
eq('간선 share 합 = 간선 나간 날 수', Math.round(shareSum * 1000) / 1000, days.length);
const wantTrunk =
  TRUNK_TRIP_COST * days.length +
  days.reduce(
    (a, d) =>
      a +
      Object.entries(d.sales).reduce(
        (b, [id, v]) => b + ((v as number) * trunkRate(Number(id))) / 100,
        0,
      ),
    0,
  );
const gotTrunk = all.reduce((a, r) => a + r.p30.deductions.trunk, 0);
eq('간선비 합계(원 단위 반올림 차이 1,000원 이내)', Math.abs(gotTrunk - wantTrunk) < 1000, true);
console.log(`참고: 간선 ${days.length}일 · 간선비 합계 ${Math.round(gotTrunk).toLocaleString()}원`);

// 9. 합계에 넣는 행 — 장한 상품 · 매입가 있음 · 별도 규칙 아님
const counted = all.filter((r) => r.counted);
const t30 = sumPeriod(counted, 'p30');
console.log(
  `\n참고: 전체 ${all.length}줄 중 합계 ${counted.length}줄 · 12월 순매출 ${t30.net.toLocaleString()} · 장한 순마진 ${t30.margin.toLocaleString()} (${t30.marginRate?.toFixed(1)}%)`,
);
const flagCount: Record<string, number> = {};
for (const r of all) for (const f of r.flags) flagCount[f] = (flagCount[f] ?? 0) + 1;
console.log('표시 건수', flagCount);

// 9. 트럭비는 한 달 단위 — 모든 간선 행의 트럭비 ÷ 간선 매출 이 같은 % 여야 한다
{
  const monthSales = days.reduce(
    (a, d) => a + Object.values(d.sales).reduce((x, v) => x + v, 0),
    0,
  );
  const tr = truckRate({ tripCost: TRUNK_TRIP_COST, trips: days.length, sales: monthSales });
  eq(
    '트럭비 예시 495,000 × 15 ÷ 127,611,380',
    Math.round(truckRate({ tripCost: 495000, trips: 15, sales: 127611380 }) * 10) / 10,
    5.8,
  );
  const off = (rows as RawRow[]).filter((r) => {
    if (!r.tr30) return false;
    const s = Object.values(r.tr30.sales).reduce((a, v) => a + v, 0);
    return s > 10000 && Math.abs(((TRUNK_TRIP_COST * r.tr30.share) / s) * 100 - tr) > 0.01;
  });
  eq('모든 간선 행 트럭비 % 같음', off.length, 0);
  console.log(
    `참고: 12월 트럭비 ${tr.toFixed(2)}% → 경기 ${(tr + 7.7).toFixed(1)}% · 경북 ${(tr + 6).toFixed(1)}%`,
  );
}

// 10. 야채 매입가 추정 — 주문 시점 매입가가 없는 야채 줄은 판매금액 × 85%(기록 없는 야채 상품도 우선 임의로 같게)
{
  const veg = all.filter((r) => r.partnerId === 1);
  const pure = veg.find((r) => r.es30 === r.q30 && r.q30 > 0 && r.r30 === 0);
  if (pure)
    eq(`야채 추정 매입 = 판매 × 85% (#${pure.productId})`, Math.round(pure.s30 * 0.85), pure.c30);
  const unknown = veg.filter((r) => r.q30 > 0 && r.nc30 > 0);
  eq('매입가 모르는 야채 수량 없음', unknown.length, 0);
  eq('SCM 요청 목록에 야채 없음', veg.filter((r) => r.flags.includes('cost_missing')).length, 0);
  console.log(`참고: 야채 추정 ${veg.filter((r) => r.es30 > 0).length}행`);
}

// 11. 수수료 없는 매장(정산 대상 외) — mock/others-*.json 이 있을 때만(scripts/build-margin-mock-others.py)
{
  const dir = 'src/janghan-margin/mock/';
  if (!existsSync(dir + 'others-rows.json') || !existsSync(dir + 'others-meta.json')) {
    console.log('참고: others-rows.json 이 없어 수수료 없는 매장 확인은 건너뜁니다');
  } else {
    const oRows = JSON.parse(readFileSync(dir + 'others-rows.json', 'utf8')) as RawRow[];
    const oMeta = JSON.parse(readFileSync(dir + 'others-meta.json', 'utf8')) as MarginMeta;
    eq(
      '수수료 없는 매장 원천 합계(판매 · 수량 · 환불)',
      [
        oRows.reduce((a, r) => a + r.s30, 0),
        oRows.reduce((a, r) => a + r.q30, 0),
        oRows.reduce((a, r) => a + r.r30, 0),
      ],
      [oMeta.totals.sales30, oMeta.totals.qty30, oMeta.totals.refund30],
    );
    const days = mergeTrunkDays(meta as MarginMeta, oMeta);
    const merged = rescaleTrunk([...(rows as RawRow[]), ...oRows], days);
    eq(
      '간선 날 합치면 트럭비 몫 합 = 간선 횟수',
      Math.round(merged.reduce((a, r) => a + (r.tr30?.share ?? 0), 0) * 1000) / 1000,
      days.length,
    );
    // 정산 대상 외 엑셀에서 온 행 전부(정성유통 브랜드는 수수료 있는 매장으로 들어간다)
    const o = merged.slice((rows as RawRow[]).length).map(calcRow);
    eq(
      '행 key 겹침 없음',
      new Set([...all.map((r) => r.key), ...o.map((r) => r.key)]).size,
      all.length + o.length,
    );
    // 계약 프랜차이즈 · 일반 식자재쿡은 앱 사용료만
    const plain = o.filter(
      (r) =>
        (r.customerType === 'contract' || r.customerType === 'general') && r.groups.length === 0,
    );
    eq(
      '계약 · 일반은 앱 사용료 말고 빠지는 돈 없음',
      plain.filter(
        (r) => r.p30.deductions.hq || r.p30.deductions.salesIncentive || r.p30.deductions.logistics,
      ).length,
      0,
    );
    // 정성유통(공통 견적서 · 부들파이터)은 정성유통 장려금 2%(부가세 제외) · 본사 지급액 없음
    const js = o.find((r) => r.brand === '부들파이터' && r.taxType === 'taxable' && r.q30 > 0);
    if (js)
      eq(
        `부들파이터 장려금 = 순매출 ÷ 1.1 × 2% (#${js.productId})`,
        [js.p30.deductions.salesIncentive, js.p30.deductions.hq],
        [pct(js.p30.net / 1.1, 2), 0],
      );
    eq(
      '정성유통 공통 견적서 모두 장려금 대상',
      o.filter((r) => r.quoteId === 320 && !r.groups.includes('jangsung')).length,
      0,
    );
    // 사계절실비식당 양정점 속리산김치 — 안주일체 전용상품 · 본사에는 36,000원
    const sk = o.find((r) => r.productId === 10034 && r.quoteId === 288);
    if (sk)
      eq(
        '사계절 속리산김치 = 안주일체 PB · 정산가 36,000',
        [sk.pbType, sk.override?.settle],
        ['PB', 36000],
      );
    // 매입가 85% 추정은 야채만
    eq(
      '매입가 추정은 야채만',
      o.filter((r) => r.flags.includes('cost_estimate') && r.partnerId !== 1).length,
      0,
    );
    eq(
      '제주 간선 행은 간선비 미정',
      o.filter((r) => r.tr30 && '7488' in r.tr30.sales && !r.flags.includes('trunk_pending'))
        .length,
      0,
    );
    eq(
      '정성유통 브랜드 줄은 모두 수수료 있는 매장',
      o.filter((r) => r.customerType === 'jangsung' && r.segment !== 'fee').length,
      0,
    );
    eq(
      '공통 견적서는 프랜차이즈마다 브랜드가 따로(공통 견적서라는 브랜드 줄 없음)',
      o.filter((r) => r.quoteId === 320 && r.brand === '정성유통 공통 견적서').length,
      0,
    );
    console.log(
      `참고: 공통 견적서 프랜차이즈 ${new Set(o.filter((r) => r.quoteId === 320).map((r) => r.brand)).size}곳`,
    );
    const t = sumPeriod(
      o.filter((r) => r.counted && r.segment === 'nofee'),
      'p30',
    );
    console.log(
      `참고: 수수료 없는 매장 12월 순매출 ${t.net.toLocaleString()} · 순마진 ${t.margin.toLocaleString()} (${t.marginRate?.toFixed(2)}%)`,
    );
  }
}

if (failed) {
  console.error(`\n✗ ${failed}건 다름`);
  process.exit(1);
}
console.log('\n모두 일치');
