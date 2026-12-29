// 정산 백과사전 계산 확인 — 노션 「견적서 대시보드 정리」 예시 금액과 비교한다
// 실행: npx tsx --tsconfig tsconfig.app.json scripts/check-guide-calc.ts
import { JANGSUNG_BRANDS } from '../src/settlement-guide/config/jangsung-pb';
import { JANGHAN_FEE_EXAMPLE } from '../src/settlement-guide/config/partners';
import { calcAppFee, calcPb } from '../src/settlement-guide/libs/pb-calc';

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

if (fail) {
  console.error(`\n${fail}건 불일치`);
  process.exit(1);
}
console.log('\n모두 일치');
