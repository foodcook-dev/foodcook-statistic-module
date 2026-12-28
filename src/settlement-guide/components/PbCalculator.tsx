// PB 정산 미니 계산기 — 수량 · 판매단가 · 매입단가를 바꿔 본사 지급액을 미리 본다(저장하지 않음)
// 브랜드를 바꾸면 부르는 쪽이 key 로 새로 그려 그 브랜드 예시에서 다시 시작한다
import { useState } from 'react';
import { Button, FormField, NumberInput } from '@foodcook/ui';
import { RotateCcw } from 'lucide-react';
import { calcPb } from '../libs/pb-calc';
import type { PbExample as Example } from '../types';
import PbExample from './PbExample';

export default function PbCalculator({
  example,
  marginRate,
}: {
  example: Example;
  marginRate: number;
}) {
  const [qty, setQty] = useState<number | null>(example.qty);
  const [unitPrice, setUnitPrice] = useState<number | null>(example.unitPrice);
  const [unitCost, setUnitCost] = useState<number | null>(example.unitCost);

  const reset = () => {
    setQty(example.qty);
    setUnitPrice(example.unitPrice);
    setUnitCost(example.unitCost);
  };
  const input = { qty: qty ?? 0, unitPrice: unitPrice ?? 0, unitCost: unitCost ?? 0 };
  const result = calcPb({ ...input, marginRate });

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-3">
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
        <FormField label="매입단가">
          <NumberInput
            size="sm"
            value={unitCost}
            onValueChange={setUnitCost}
            suffix="원"
            max={100_000_000}
          />
        </FormField>
      </div>
      <PbExample example={{ ...example, ...input }} marginRate={marginRate} result={result} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="t-caption-12 text-fg-muted">
          장한유통 마진율 {marginRate}%는 브랜드마다 정해져 있습니다. 계산기는 저장되지 않습니다.
        </p>
        <Button size="sm" variant="ghost" icon={RotateCcw} onClick={reset}>
          예시 값으로
        </Button>
      </div>
    </div>
  );
}
