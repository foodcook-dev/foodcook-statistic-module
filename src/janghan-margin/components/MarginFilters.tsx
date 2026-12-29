// 필터 줄 — 정산 종류 · 브랜드 · 상품 검색 · 보기 옵션
import { SearchInput, Segmented, Select, Toggle } from '@foodcook/ui';
import { GROUP_LABEL } from '../config/rules';
import type { Filters } from '../hooks/useMarginData';
import type { Group } from '../types';

const GROUPS: { value: 'all' | Group; label: string }[] = [
  { value: 'all', label: '전체' },
  ...(Object.keys(GROUP_LABEL) as Group[]).map((g) => ({ value: g, label: GROUP_LABEL[g] })),
];

export default function MarginFilters({
  filters,
  onChange,
  brands,
  brandGroups,
  showTableOptions = true,
}: {
  filters: Filters;
  onChange: (f: Filters) => void;
  brands: string[];
  /** 표 보기 옵션(묶기 · 빠진 상품 · 장한 외)까지 보일지 */
  showTableOptions?: boolean;
  /** 브랜드마다 해당하는 정산 종류 — 정산 종류를 바꿀 때 고른 브랜드가 해당 없으면 「브랜드 전체」로 되돌린다 */
  brandGroups?: Record<string, Group[]>;
}) {
  const set = <K extends keyof Filters>(k: K, v: Filters[K]) => onChange({ ...filters, [k]: v });
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Segmented
          size="sm"
          aria-label="정산 종류"
          value={filters.group}
          onChange={(v) => {
            const keep =
              v === 'all' ||
              filters.brand === 'all' ||
              (brandGroups?.[filters.brand] ?? []).includes(v as Group);
            onChange({ ...filters, group: v, brand: keep ? filters.brand : 'all' });
          }}
          items={GROUPS}
        />
        <Select
          size="sm"
          aria-label="브랜드"
          className="w-48"
          value={filters.brand}
          onChange={(v) => set('brand', v)}
          options={[
            { value: 'all', label: '브랜드 전체' },
            ...brands.map((b) => ({ value: b, label: b })),
          ]}
        />
        <SearchInput
          size="sm"
          wrapClassName="w-full sm:w-64"
          placeholder="상품명 또는 상품번호"
          aria-label="상품 찾기"
          value={filters.q}
          onChange={(e) => set('q', e.target.value)}
          onClear={() => set('q', '')}
        />
      </div>
      {showTableOptions && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Toggle
            label="견적서별로 나눠 보기"
            checked={!filters.byProduct}
            onChange={(v) => set('byProduct', !v)}
          />
          <Toggle
            label="합계에서 빠진 상품도 보기"
            checked={filters.showExcluded}
            onChange={(v) => set('showExcluded', v)}
          />
          <Toggle
            label="장한 외 파트너사 포함(싱싱 · 수랑 · 유나팩)"
            checked={filters.includeNonJanghan}
            onChange={(v) => set('includeNonJanghan', v)}
          />
        </div>
      )}
    </div>
  );
}
