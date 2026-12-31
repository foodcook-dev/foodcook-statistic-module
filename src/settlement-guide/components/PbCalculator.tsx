// 정성유통 브랜드 정산 미니 계산기 — 수량 · 단가 · 과세 여부를 바꿔 본사 지급액 · 정성유통 장려금을 미리 본다(저장하지 않음)
// 브랜드를 바꾸면 부르는 쪽이 key 로 새로 그려 그 브랜드 예시에서 다시 시작한다
import { useState } from 'react';
import { Button, FormField, NumberInput, RadioGroup } from '@foodcook/ui';
import { RotateCcw } from 'lucide-react';
import type { PbExample as Example } from '../types';
import PbExample from './PbExample';

type Tax = 'taxable' | 'exempt';
const TAX_OPTIONS: { value: Tax; label: string }[] = [
  { value: 'taxable', label: '과세' },
  { value: 'exempt', label: '면세' },
];

export default function PbCalculator({
  example,
  marginRate,
}: {
  example: Example;
  /** PB 장한 마진 % — 본사 지급액이 없는 브랜드는 null(매입단가 칸을 숨긴다) */
  marginRate: number | null;
}) {
  const [tax, setTax] = useState<Tax>('taxable');
  const [qty, setQty] = useState<number | null>(example.qty);
  const [unitPrice, setUnitPrice] = useState<number | null>(example.unitPrice);
  const [unitCost, setUnitCost] = useState<number | null>(example.unitCost);

  const reset = () => {
    setQty(example.qty);
    setUnitPrice(example.unitPrice);
    setUnitCost(example.unitCost);
    setTax('taxable');
  };
  const input = { qty: qty ?? 0, unitPrice: unitPrice ?? 0, unitCost: unitCost ?? 0 };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <FormField label="판매 수량">
          <NumberInput size="sm" value={qty} onValueChange={setQty} suffix="개" max={1_000_000} />
        </FormField>
        <FormField label="판매단가">
          <NumberInput
            size="sm"
            value={unitPrice}
            onValueChange={setUnitPrice}
            suffix="원"
            max={100_000_000}
          />
        </FormField>
        {marginRate != null && (
          <FormField label="매입단가">
            <NumberInput
              size="sm"
              value={unitCost}
              onValueChange={setUnitCost}
              suffix="원"
              max={100_000_000}
            />
          </FormField>
        )}
        <FormField label="상품 과세 여부">
          <RadioGroup
            value={tax}
            onChange={setTax}
            options={TAX_OPTIONS}
            aria-label="상품 과세 여부"
          />
        </FormField>
      </div>
      <PbExample input={input} marginRate={marginRate} taxable={tax === 'taxable'} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="t-caption-12 text-fg-muted">
          {marginRate != null && `장한유통 마진율 ${marginRate}%는 브랜드마다 정해져 있습니다. `}
          계산기는 저장되지 않습니다.
        </p>
        <Button size="sm" variant="ghost" icon={RotateCcw} onClick={reset}>
          예시 값으로
        </Button>
      </div>
    </div>
  );
}
