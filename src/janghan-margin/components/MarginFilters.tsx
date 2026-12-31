// 필터 줄 — 매장 묶음 · 판매사업자 · 정산 종류 · 브랜드 · 상품 검색 · 보기 옵션
import { SearchInput, Segmented, Select, Toggle } from '@foodcook/ui';
import { CUSTOMER_LABEL, SEGMENT_LABEL } from '../config/labels';
import BrandPicker from './BrandPicker';
import { GROUP_LABEL } from '../config/rules';
import type { Filters } from '../hooks/useMarginFilters';
import type { Group } from '../types';

const SEGMENTS: { value: Filters['segment']; label: string }[] = [
  { value: 'fee', label: SEGMENT_LABEL.fee },
  { value: 'nofee', label: SEGMENT_LABEL.nofee },
  { value: 'all', label: SEGMENT_LABEL.all },
];

const CUSTOMERS: { value: Filters['customer']; label: string }[] = [
  { value: 'all', label: '판매사업자 전체' },
  ...(['contract', 'general', 'app_buyer'] as const).map((c) => ({
    value: c,
    label: CUSTOMER_LABEL[c],
  })),
];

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
  othersReady = false,
}: {
  filters: Filters;
  onChange: (f: Filters) => void;
  brands: string[];
  /** 표 보기 옵션(묶기 · 빠진 상품 · 장한 외)까지 보일지 */
  showTableOptions?: boolean;
  /** 브랜드마다 해당하는 정산 종류 — 정산 종류를 바꿀 때 고른 브랜드가 해당 없으면 「브랜드 전체」로 되돌린다 */
  brandGroups?: Record<string, Group[]>;
  /** 수수료 없는 매장 목데이터가 있는지(meta 응답의 othersReady) — 없으면 매장 묶음 고르기를 숨긴다 */
  othersReady?: boolean;
}) {
  const set = <K extends keyof Filters>(k: K, v: Filters[K]) => onChange({ ...filters, [k]: v });
  return (
    <div className="flex flex-col gap-3">
      {othersReady && (
        <div className="flex flex-wrap items-center gap-2">
          <Segmented
            size="sm"
            aria-label="수수료 있는 매장 · 없는 매장"
            value={filters.segment}
            onChange={(v) =>
              onChange({
                ...filters,
                segment: v,
                // 수수료 있는 매장에는 손님 유형이 없다 · 묶음을 바꾸면 브랜드도 풀어 준다
                customer: v === 'fee' ? 'all' : filters.customer,
                brand: 'all',
              })
            }
            items={SEGMENTS}
          />
          {filters.segment !== 'fee' && (
            <Select
              size="sm"
              aria-label="판매사업자"
              className="w-60"
              value={filters.customer}
              onChange={(v) => onChange({ ...filters, customer: v, brand: 'all' })}
              options={CUSTOMERS}
            />
          )}
        </div>
      )}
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
        <BrandPicker value={filters.brand} onChange={(v) => set('brand', v)} brands={brands} />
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
