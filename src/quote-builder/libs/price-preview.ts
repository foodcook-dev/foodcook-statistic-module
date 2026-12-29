// 가격 설정 계산식 미리보기 — 새 계산을 만들지 않고 libs/calc.ts 의 resolveLine · linePrice 결과를 문장으로 옮긴다
import { PRICE_PREVIEW } from '../config/labels';
import type { PriceDefault, QuoteLine } from '../types';
import { linePrice, resolveLine } from './calc';

type Line = Pick<QuoteLine, 'mode' | 'value' | 'listPrice' | 'purchase'>;

/** 이 줄의 계산식 한 줄 — 마진율 · 할인율 방식만. 나머지 방식 · 값 없음은 null */
export function pricePreview(raw: Line, def: PriceDefault): string | null {
  const line = resolveLine(raw, def);
  if (line.mode === 'fixed_margin') {
    if (!line.purchase) return PRICE_PREVIEW.noPurchase;
    const price = linePrice(line);
    if (line.value == null || price == null) return null;
    return PRICE_PREVIEW.margin(line.purchase, line.value, price);
  }
  if (line.mode === 'fixed_discount') {
    const price = linePrice(line);
    if (line.value == null || price == null) return null;
    return PRICE_PREVIEW.discount(line.listPrice, line.value, price);
  }
  return null;
}

/** 드롭다운 예시 — 지금 값이 그 방식이면 그 값, 아니면 예시 %(마진 10 · 할인 5)로 */
export function optionExample(l: Line, mode: 'fixed_margin' | 'fixed_discount'): string | null {
  const rate = l.mode === mode && l.value != null ? l.value : mode === 'fixed_margin' ? 10 : 5;
  const price = linePrice({ ...l, mode, value: rate });
  if (price == null) return null;
  return mode === 'fixed_margin'
    ? PRICE_PREVIEW.marginOption(l.purchase!, rate, price)
    : PRICE_PREVIEW.discountOption(l.listPrice, rate, price);
}
