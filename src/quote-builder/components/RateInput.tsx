// % 입력칸 — cook-ui NumberInput 은 소수점을 지워서(3.5 → 35) % 는 이 칸으로 받는다
// 입력 중인 글자("3.")는 그대로 두고, 숫자로 읽히면 onValueChange 로 올린다. 소수 둘째 자리까지.
import { useState } from 'react';
import { Input, type InputProps } from '@foodcook/ui';

const parse = (s: string): number | null => (s === '' || s === '.' ? null : Number(s));

export default function RateInput({
  value,
  onValueChange,
  ...rest
}: Omit<InputProps, 'value' | 'onChange' | 'inputMode'> & {
  value: number | null;
  onValueChange: (v: number | null) => void;
}) {
  const [text, setText] = useState(value == null ? '' : String(value));
  // 밖에서 값이 바뀌면(기본값 칩 · 초기화) 글자도 맞춘다 — 렌더 중 맞추기(effect 대신)
  const [seen, setSeen] = useState(value);
  if (seen !== value) {
    setSeen(value);
    if (parse(text) !== value) setText(value == null ? '' : String(value));
  }

  return (
    <Input
      inputMode="decimal"
      className="num text-right"
      value={text}
      onChange={(e) => {
        const raw = e.target.value.replace(/[^\d.]/g, '');
        // 숫자 · 점 하나 · 소수 둘째 자리까지만 받는다
        if (!/^\d*\.?\d{0,2}$/.test(raw)) return;
        setText(raw);
        const n = parse(raw);
        setSeen(n);
        onValueChange(n);
      }}
      onClear={() => {
        setText('');
        setSeen(null);
        onValueChange(null);
      }}
      {...rest}
    />
  );
}
