// 브랜드 정산 규칙 요약 확인 — npx tsx --tsconfig tsconfig.app.json scripts/check-brand-rules.ts
// 1) 대표 예시 기대값 2) 실데이터 견적서(src/quote-builder/mock, gitignore) 전부에 brandRulesForQuote · lineRuleTags 를 돌려 오류 0
// 실데이터 JSON 이 없으면 2) 는 건너뛴다.
import fs from 'node:fs';
import path from 'node:path';
import {
  brandRulesForQuote,
  jangsungPbSplit,
  lineRuleTags,
  matchBrand,
  type BrandRuleSummary,
  type LineRuleTag,
  type ProductType,
} from '../src/settlement-guide/libs/brand-rules';

let failed = 0;
function eq(name: string, got: unknown, want: unknown) {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) failed += 1;
  console.log(
    `${ok ? '✓' : '✗'} ${name}: ${JSON.stringify(got)}${ok ? '' : ` (기대 ${JSON.stringify(want)})`}`,
  );
}
const tagsOf = (f: string, q: number, pid: number, t?: ProductType) =>
  lineRuleTags(brandRulesForQuote(f, q), pid, t).map((x) => x.label);

// 1. 이름 매칭
eq('김치찜이최고야 서울', matchBrand('김치찜이최고야 서울', 153), '김치찜이최고야');
eq('교동닭칼국수(가맹점)', matchBrand('교동닭칼국수(가맹점)', 198), '교동닭칼국수');
eq('사계절실비식당 → 안주일체', matchBrand('사계절실비식당', 288), '안주일체');
eq('정성유통 공통 견적서', matchBrand('정성유통 공통 견적서', 320), '정성유통 공통 견적서');
eq('엔츠노래타운', matchBrand('엔츠노래타운', 270), '엔츠노래타운');
eq('에스에이치', matchBrand('에스에이치', 321), '에스에이치');
eq('공통 견적서 — 본사 지급 뱃지 없음', tagsOf('정성유통 공통 견적서', 320, 1), []);
eq('박만석 견적서 → 박만석 돼지곰탕', matchBrand('박만석돼지곰탕(직영)', 226), '박만석 돼지곰탕');
eq('놀부(부장모) — 백과사전에 없음', brandRulesForQuote('놀부(부장모)', 120), null);

// 2. 물류수수료 + 매출장려금 — 김치찜이최고야는 둘 다
const kimchi = brandRulesForQuote('김치찜이최고야', 16)!;
eq('김치찜 물류 · 장려금 둘 다', [!!kimchi.logistics, kimchi.incentive?.baseRate], [true, 3]);
eq('김치찜 삼겹(10093) — 물류수수료로 한 번만', tagsOf('김치찜이최고야', 16, 10093), [
  '물류수수료 3,370원',
]);
eq('김치찜 일반 상품 — 기본요율', tagsOf('김치찜이최고야', 16, 1), ['장려금 3%']);
eq('수국칼 매운김치분말(5040)', tagsOf('수국칼(부울경가맹/바른축산택배)', 196, 5040), [
  '물류수수료 133,600원',
]);
eq('수국칼 스페어립(3998) 10%', tagsOf('수국칼(부울경가맹/바른축산택배)', 196, 3998), [
  '물류수수료 10%',
]);
eq('상상짬뽕 콩식용유(2065) 건당', tagsOf('상상짬뽕', 75, 2065), ['건당 1,000원']);
eq('상상짬뽕 계란(1560) 제외', tagsOf('상상짬뽕', 75, 1560), ['장려금 제외']);
eq('박만석 쌀(176) 물류 3,050원', tagsOf('박만석돼지곰탕(가맹/바른축산택배)', 240, 176), [
  '물류수수료 3,050원',
]);

// 3. 정성유통 — PB · NB · 분류 예외 · 별도 요율
eq('한다솥 소불고기솥밥소스(10341, 전용) PB 10%', tagsOf('한다솥', 295, 10341, '전용'), [
  'PB 장한 10%',
]);
eq('한다솥 삼치(10337, ERP 전용) NB 8%', tagsOf('한다솥', 295, 10337, '전용'), ['NB 본사 8%']);
eq('한다솥 자반고등어(10505) NB 5%', tagsOf('한다솥', 295, 10505, '범용'), ['NB 본사 5%']);
eq('한다솥 수저집(10343, ERP 전용) NB 3%', tagsOf('한다솥', 295, 10343, '전용'), ['NB 본사 3%']);
eq('한다솥 일반 범용 NB 3%', tagsOf('한다솥', 295, 10359, '범용'), ['NB 본사 3%']);
eq('오사카멘치 우동육수(10138, ERP 기본) PB 10%', tagsOf('오사카멘치', 276, 10138, '기본'), [
  'PB 장한 10%',
]);
eq('안주일체 속리산김치(10034, 원가 보정 전용) PB 7%', tagsOf('안주일체', 277, 10034, '기본'), [
  'PB 장한 7%',
]);
eq(
  '사계절실비식당 — 안주일체 전용상품만',
  [tagsOf('사계절실비식당', 288, 9963, '기본'), tagsOf('사계절실비식당', 288, 1, '기본')],
  [['PB 장한 7%'], []],
);
eq('가야왕족 NB 없음', tagsOf('가야왕족', 290, 1, '범용'), []);
eq(
  '부막 코호연어살(10488) — 별도 요율은 한다솥만, 부막 NB 4%',
  tagsOf('부막', 289, 10488, '범용'),
  ['NB 본사 4%'],
);
const handa = brandRulesForQuote('한다솥', 295)!;
eq(
  '한다솥 별도 요율 목록',
  handa.jangsung?.nbRateOverrides.map((i) => `${i.productNo}:${i.rate}`),
  ['10337:8', '10329:8', '10347:8', '10332:8', '10488:8', '10505:5'],
);
eq('한다솥 guidePath', handa.guidePath, { jangsung: '#/jangsung?brand=handasot' });
eq('PB 나누기 23,500 · 매입 5,830 · 10%', jangsungPbSplit(23500, 5830, 10), {
  cost: 5830,
  jangsung: 2350,
  hq: 15320,
});

// 4. 실데이터 견적서 전부
const mock = path.resolve(import.meta.dirname ?? __dirname, '../src/quote-builder/mock');
const estFile = path.join(mock, 'estimates.json');
if (!fs.existsSync(estFile)) {
  console.log('\n참고: 실데이터 JSON 이 없어 전 견적서 확인은 건너뜁니다.');
} else {
  type Est = { id: number; franchise: string; status: string; lineCount: number };
  const ests = JSON.parse(fs.readFileSync(estFile, 'utf8')) as Est[];
  let errors = 0;
  let lines = 0;
  const kinds: Record<string, number> = {};
  const bad = (msg: string) => {
    errors += 1;
    if (errors <= 10) console.log(`  ✗ ${msg}`);
  };
  const checkSummary = (e: Est, s: BrandRuleSummary) => {
    if (!s.brand) bad(`#${e.id} brand 없음`);
    if (!s.logistics && !s.incentive && !s.jangsung) bad(`#${e.id} 규칙이 하나도 없음`);
    for (const k of ['logistics', 'incentive', 'jangsung'] as const)
      if (s[k] && !s.guidePath[k]) bad(`#${e.id} ${k} guidePath 없음`);
  };
  const checkTag = (e: Est, pid: number, t: LineRuleTag) => {
    if (!t.label || !t.help) bad(`#${e.id} ${pid} 빈 label/help`);
    if (t.amount != null && !(t.amount > 0)) bad(`#${e.id} ${pid} amount ${t.amount}`);
    if (t.rate != null && !(t.rate > 0)) bad(`#${e.id} ${pid} rate ${t.rate}`);
    if (/요[.)]|다\.$/.test(t.help) && !/니다/.test(t.help)) bad(`#${e.id} ${pid} 문체 ${t.help}`);
  };
  const matched: string[] = [];
  const unmatched: string[] = [];
  for (const e of ests) {
    let s: BrandRuleSummary | null = null;
    try {
      s = brandRulesForQuote(e.franchise, e.id);
      if (s) checkSummary(e, s);
      const f = path.join(mock, 'estimate-lines', `${e.id}.json`);
      const raws = fs.existsSync(f)
        ? (JSON.parse(fs.readFileSync(f, 'utf8')) as {
            productId: number;
            productType: ProductType;
          }[])
        : [];
      for (const r of raws) {
        lines += 1;
        const tags = lineRuleTags(s, r.productId, r.productType);
        if (new Set(tags.map((t) => t.kind)).size !== tags.length)
          bad(`#${e.id} ${r.productId} 같은 종류 뱃지 중복`);
        for (const t of tags) {
          checkTag(e, r.productId, t);
          kinds[t.kind] = (kinds[t.kind] ?? 0) + 1;
        }
      }
    } catch (err) {
      bad(`#${e.id} ${e.franchise} 예외 ${(err as Error).message}`);
    }
    if (e.status === '계약-적용중')
      (s ? matched : unmatched).push(
        s ? `#${e.id} ${e.franchise} → ${s.brand}` : `#${e.id} ${e.franchise}`,
      );
  }
  eq(`실데이터 견적서 ${ests.length}건 · 상품 ${lines}줄 오류`, errors, 0);
  console.log('뱃지 수', kinds);
  console.log(`\n적용 중 견적서 매칭됨 ${matched.length}건:\n  ${matched.join('\n  ')}`);
  console.log(`\n적용 중 견적서 매칭 안 됨 ${unmatched.length}건:\n  ${unmatched.join(' · ')}`);
}

if (failed) {
  console.error(`\n✗ ${failed}건 다름`);
  process.exit(1);
}
console.log('\n모두 일치');
