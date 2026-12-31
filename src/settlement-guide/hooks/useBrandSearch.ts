// 브랜드 · 용어 교차 검색 — 브랜드 이름 하나로 걸린 정산을 모두 찾는다
import { useMemo } from 'react';
import { TERMS } from '../config/labels';
import { INCENTIVES } from '../config/incentives';
import { JANGSUNG_BRANDS, JANGSUNG_INCENTIVE_RATE } from '../config/jangsung-pb';
import { PARTNERS } from '../config/partners';
import type { Term } from '../types';

/** 브랜드가 걸린 정산 하나 */
export interface BrandHit {
  kind: '파트너사' | '물류수수료' | '매출장려금' | '정성유통 브랜드 정산';
  /** 한 줄 요약 */
  summary: string;
  to: string;
}

export interface BrandEntry {
  name: string;
  hits: BrandHit[];
}

const norm = (s: string) => s.replace(/\s+/g, '').toLowerCase();
const rateText = (r: number) => `${r}%`;

/** 모든 브랜드를 한 번만 묶는다 — 이름이 서로 포함되면 같은 브랜드(박만석 ↔ 박만석 돼지곰탕) */
function buildIndex(): BrandEntry[] {
  const list: BrandEntry[] = [];
  const add = (name: string, hit: BrandHit) => {
    const n = norm(name);
    const found = list.find((e) => {
      const m = norm(e.name);
      return m === n || (n.length > 2 && m.length > 2 && (m.includes(n) || n.includes(m)));
    });
    if (found) {
      found.hits.push(hit);
      if (name.length > found.name.length) found.name = name;
    } else list.push({ name, hits: [hit] });
  };

  for (const p of PARTNERS) {
    add(p.name, { kind: '파트너사', summary: p.summary, to: `/partners?p=${p.id}` });
    for (const b of p.brands ?? [])
      add(b, {
        kind: '물류수수료',
        summary: `${p.name} PB 상품 물류수수료(가맹점만) — 쿡을 거쳐 본사에 지급`,
        to: `/partners?p=${p.id}`,
      });
  }
  add('한창미트', {
    kind: '파트너사',
    summary: '장한유통의 매입사입니다. 장한유통 정산에 포함됩니다.',
    to: '/partners?p=janghan',
  });

  for (const f of INCENTIVES) {
    const rates = f.baseRates
      .map((r) => (r.label ? `${r.label} ${rateText(r.rate)}` : rateText(r.rate)))
      .join(' / ');
    const perUnit = f.items.filter((i) => i.basis === 'per_unit').length;
    const summary = f.exception
      ? '예외 — 따로 관리합니다'
      : `기본요율 ${rates}${perUnit ? ` · 건당지급 ${perUnit}개` : ''}`;
    for (const name of f.names)
      add(name, { kind: '매출장려금', summary, to: `/incentive?id=${f.id}` });
  }

  for (const b of JANGSUNG_BRANDS) {
    const parts = [
      b.pbMargin != null ? `PB 장한 마진 ${rateText(b.pbMargin)}` : null,
      b.nbRate != null ? `NB ${rateText(b.nbRate)}` : null,
    ].filter(Boolean);
    add(b.name, {
      kind: '정성유통 브랜드 정산',
      summary: [
        ...(parts.length ? parts : ['본사 지급 없음']),
        `정성유통 장려금 ${rateText(JANGSUNG_INCENTIVE_RATE)}`,
      ].join(' · '),
      to: `/jangsung?brand=${b.id}`,
    });
  }
  return list;
}

const INDEX = buildIndex();

export function useBrandSearch(query: string): { brands: BrandEntry[]; terms: Term[] } {
  return useMemo(() => {
    const q = norm(query);
    if (!q) return { brands: [], terms: [] };
    return {
      brands: INDEX.filter((e) => norm(e.name).includes(q)),
      terms: TERMS.filter((t) => [t.word, ...(t.aka ?? [])].some((w) => norm(w).includes(q))),
    };
  }, [query]);
}
