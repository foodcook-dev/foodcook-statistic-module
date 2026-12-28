// 선택 상품만 바꾸기 — 표 바로 위 한 줄. 팝업 없이 [무엇][방식][값] 을 고르고 바로 적용한다(레퍼런스 4.7 "2줄")
import { useState } from 'react';
import FeeValueInput from './FeeValueInput';
import { Button, Select } from '@foodcook/ui';
import { useIsMobile } from '@foodcook/ui/hooks';
import { FEE_KIND, FEE_MODE, PRICE_MODE } from '../config/labels';
import type { FeeKind, FeeMode, PriceMode } from '../types';

export type BulkTarget = 'price' | FeeKind;
export type BulkScope = 'selected' | 'visible';
export interface BulkChange {
  target: BulkTarget;
  mode: PriceMode | FeeMode;
  value: number | null;
}

const PRICE_MODES: PriceMode[] = ['inherit', 'fixed_discount', 'fixed_margin', 'no_discount'];
const FEE_MODES: FeeMode[] = ['inherit', 'rate', 'amount', 'none'];

const unitFor = (target: BulkTarget, mode: string): '%' | '원' | null => {
  if (target === 'price') return mode === 'fixed_discount' || mode === 'fixed_margin' ? '%' : null;
  return mode === 'rate' ? '%' : mode === 'amount' ? '원' : null;
};

export default function BulkEditBar({
  selectedCount,
  visibleCount,
  onApply,
  onClear,
}: {
  selectedCount: number;
  visibleCount: number;
  onApply: (scope: BulkScope, change: BulkChange) => void;
  onClear: () => void;
}) {
  const mobile = useIsMobile();
  const [target, setTarget] = useState<BulkTarget>('logistics');
  const [mode, setMode] = useState<string>('rate');
  const [value, setValue] = useState<number | null>(null);
  const unit = unitFor(target, mode);
  const ready = unit == null || value != null;
  const modes =
    target === 'price'
      ? PRICE_MODES.map((m) => ({
          value: m as string,
          label: PRICE_MODE[m].label,
          hint: PRICE_MODE[m].easy,
        }))
      : FEE_MODES.map((m) => ({ value: m as string, label: FEE_MODE[m] }));
  const change = (): BulkChange => ({
    target,
    mode: mode as BulkChange['mode'],
    value: unit ? value : null,
  });

  return (
    <div className="border-line-subtle bg-muted flex flex-col gap-2 rounded-md border p-2 lg:flex-row lg:flex-wrap lg:items-center lg:p-3">
      <div className="flex items-center justify-between gap-2 lg:contents">
        <span className="t-body-13 text-fg-strong font-semibold">
          {selectedCount > 0 ? `선택한 ${selectedCount}개` : '상품을 체크하고'}
        </span>
        {selectedCount > 0 && (
          <Button size="sm" variant="ghost" className="lg:order-last" onClick={onClear}>
            선택 해제
          </Button>
        )}
      </div>
      <div className="grid grid-cols-2 gap-2 lg:flex lg:items-center">
        <Select<BulkTarget>
          size="sm"
          className="w-full lg:w-44"
          aria-label="바꿀 항목"
          value={target}
          onChange={(t) => {
            setTarget(t);
            setMode(t === 'price' ? 'fixed_discount' : 'rate');
            setValue(null);
          }}
          options={[
            { value: 'logistics', label: FEE_KIND.logistics },
            { value: 'incentive', label: FEE_KIND.incentive },
            { value: 'price', label: '가격 설정' },
          ]}
        />
        <Select
          size="sm"
          className="w-full lg:w-52"
          aria-label="방식"
          value={mode}
          onChange={setMode}
          options={modes}
        />
        {!mobile && unit && (
          <FeeValueInput
            size="sm"
            wrapClassName="w-28"
            value={value}
            onValueChange={setValue}
            suffix={unit}
            aria-label="값"
          />
        )}
      </div>
      <div
        className={`grid gap-2 lg:ml-auto lg:flex lg:items-center ${mobile && unit ? 'grid-cols-3' : 'grid-cols-2'}`}
      >
        {mobile && unit && (
          <FeeValueInput
            size="sm"
            wrapClassName="w-full"
            value={value}
            onValueChange={setValue}
            suffix={unit}
            aria-label="값"
          />
        )}
        <Button
          size="sm"
          variant="primary"
          disabled={!selectedCount || !ready}
          onClick={() => onApply('selected', change())}
        >
          {mobile
            ? `선택 ${selectedCount}개 적용`
            : selectedCount
              ? `선택한 ${selectedCount}개에 적용`
              : '선택한 상품에 적용'}
        </Button>
        <Button
          size="sm"
          variant="secondary"
          disabled={!visibleCount || !ready}
          onClick={() => onApply('visible', change())}
        >
          {mobile ? `전체 ${visibleCount}개 적용` : `보이는 상품 전체(${visibleCount})에 적용`}
        </Button>
      </div>
    </div>
  );
}
