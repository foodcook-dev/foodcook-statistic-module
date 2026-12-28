// 물류수수료 · 장려금 값 칸 — % 면 소수까지 받는 RateInput, 원이면 콤마 붙는 NumberInput
import { NumberInput } from '@foodcook/ui';
import type { ComponentProps } from 'react';
import RateInput from './RateInput';

export default function FeeValueInput(props: ComponentProps<typeof NumberInput>) {
  return props.suffix === '%' ? <RateInput {...props} /> : <NumberInput {...props} />;
}
