// 정산 백과사전 계산 확인 — 노션 「견적서 대시보드 정리」 예시 금액과 비교한다
// 실행: npx tsx --tsconfig tsconfig.app.json scripts/check-guide-calc.ts
import {
  JANGSUNG_BRANDS,
  JANGSUNG_INCENTIVE_RATE,
} from '../src/settlement-guide/config/jangsung-pb';
import { findOverride } from '../src/settlement-guide/config/cost-overrides';
import { trunkPending, trunkRate, trunkRegion } from '../src/settlement-guide/config/trunk';
import { JANGHAN_FEE_EXAMPLE } from '../src/settlement-guide/config/partners';
import { calcAppFee, calcJangsungIncentive, calcPb } from '../src/settlement-guide/libs/pb-calc';

/** 본사 지급액 기대값(노션 예시) */
const EXPECTED: Record<string, { payout: number; margin: number }> = {
  osaka: { payout: 110640, margin: 25200 },
  anju: { payout: 599742, margin: 127218 },
  gaya: { payout: 6100, margin: 4400 },
  gyeongsang: { payout: 242456, margin: 89678 },
  bumak: { payout: 20128, margin: 34272 },
  simya: { payout: 17000, margin: 8000 },
  handasot: { payout: 490240, margin: 75200 },
};

let fail = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fail++;
  console.log(
    `${ok ? '✔' : '✘'} ${name}: ${JSON.stringify(got)}${ok ? '' : ` (기대 ${JSON.stringify(want)})`}`,
  );
};

for (const b of JANGSUNG_BRANDS) {
  const want = EXPECTED[b.id];
  if (!b.example || b.pbMargin == null) continue;
  if (!want) {
    fail++;
    console.log(`✘ ${b.name}: 기대값 없음`);
    continue;
  }
  const r = calcPb({ ...b.example, marginRate: b.pbMargin });
  eq(`${b.name} 본사 지급액 · 장한 마진`, [r.payout, r.margin], [want.payout, want.margin]);
}

eq('앱 수수료 6.6% (100만 원)', calcAppFee(1_000_000, 6.6), { fee: 66000, net: 934000 });
eq('앱 수수료 4.95% (100만 원)', calcAppFee(1_000_000, 4.95), { fee: 49500, net: 950500 });

const j = JANGHAN_FEE_EXAMPLE;
eq('장한 앱 사용료 예시', calcAppFee(j.order - j.uniform - j.cancel, j.rate).fee, 62040);

// 간선 — [간선업체, %, 미정 여부]
const trunk = (id: number) => [trunkRegion(id), trunkRate(id), trunkPending(id)];
eq('간선 경북 매장', trunk(7454), ['gyeongbuk', 6, false]);
eq('간선 강릉 매장', trunk(7612), ['gyeonggi', 7.7, false]);
eq('간선 제주 매장 — 미정', trunk(7488), ['jeju', 0, true]);
eq('간선 표에 없는 매장 — 미정', trunk(1), [null, 0, true]);

// 본사 지급액이 없는 정성유통 브랜드 — 이름은 ERP 표기와 같아야 한다
for (const name of ['정성유통 공통 견적서', '부들파이터', '엔츠노래타운', '에스에이치']) {
  const b = JANGSUNG_BRANDS.find((x) => x.name === name);
  eq(`${name} 본사 지급 없음`, b && [b.pbMargin, b.nbRate], [null, null]);
}

// 사계절실비식당 양정점(288)의 안주일체 전용상품
eq('속리산김치 @288 본사 정산 매입가', findOverride(10034, 288)?.settle, {
  kind: 'fixed',
  value: 36000,
});
eq('참기름 @288 안주일체 전용', findOverride(10019, 288)?.exclusive, true);
eq('참기름 @277 보정 없음', findOverride(10019, 277), null);

// 계산해 보기 — 정성유통 장려금(부가세 제외 × 2%) · 장한에 남는 돈(장한 마진 − 장려금)
const incentive = (sales: number, taxable: boolean) =>
  calcJangsungIncentive(sales, taxable, JANGSUNG_INCENTIVE_RATE);
eq(
  '장려금 110,000원 과세 · 면세',
  [incentive(110000, true), incentive(110000, false)],
  [2000, 2200],
);
eq(
  '장려금 오사카멘치 예시 252,000원 과세 · 면세',
  [incentive(252000, true), incentive(252000, false)],
  [4582, 5040],
);
eq('장한에 남는 돈 오사카멘치 예시', 25200 - incentive(252000, true), 20618);
eq('장려금 안주일체 예시 1,817,400원 과세', incentive(1817400, true), 33044);

if (fail) {
  console.error(`\n${fail}건 불일치`);
  process.exit(1);
}
console.log('\n모두 일치');
