// 견적서 기본값 — 견적가 · 물류수수료 · 본사 장려금. 상품별로 "견적서 기본값"을 고른 줄은 모두 이 값을 따른다
import { useEffect, useState, type ReactNode } from 'react';
import FeeValueInput from './FeeValueInput';
import { Button, Card, CardHeader, Segmented, Tooltip } from '@foodcook/ui';
import { FEE_KIND, FEE_MODE, PRICE_MODE, priceModeHint } from '../config/labels';
import { priceDefaultOf } from '../libs/calc';
import { describeFee, describePriceDefault } from '../libs/diff';
import type {
  EstimateMeta,
  FeeKind,
  FeeMode,
  FeeSetting,
  PriceDefault,
  QuoteDraft,
} from '../types';

export const unitOf = (m: FeeMode) => (m === 'rate' ? '%' : m === 'amount' ? '원' : null);

/** 한 줄 — 이름 · 방식 · 값 · (프리셋) · 적용 */
function Row<M extends string>({
  title,
  now,
  modes,
  mode,
  onMode,
  value,
  onValue,
  unit,
  extra,
  readOnly,
  changed,
  ready,
  onApply,
}: {
  title: string;
  now: string;
  modes: { value: M; label: ReactNode }[];
  mode: M;
  onMode: (m: M) => void;
  value: number | null;
  onValue: (v: number | null) => void;
  unit: '%' | '원' | null;
  extra?: ReactNode;
  readOnly: boolean;
  changed: boolean;
  ready: boolean;
  onApply: () => void;
}) {
  return (
    <div className="border-line-subtle flex flex-col gap-2 border-t py-3 first:border-t-0 lg:flex-row lg:flex-wrap lg:items-center lg:gap-3">
      <div className="flex items-baseline gap-2 lg:w-36 lg:flex-col lg:gap-0">
        <span className="t-body-14 text-fg-strong font-semibold">{title}</span>
        <span className="t-caption-12 text-fg-muted">지금 {now}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Segmented<M>
          size="sm"
          aria-label={`${title} 방식`}
          value={mode}
          onChange={onMode}
          items={modes.map((m) => ({ ...m, disabled: readOnly }))}
        />
        {unit && (
          <FeeValueInput
            size="sm"
            wrapClassName="w-28"
            value={value}
            onValueChange={onValue}
            suffix={unit}
            readOnly={readOnly}
            aria-label={`${title} 값`}
          />
        )}
      </div>
      {extra}
      <Button
        size="sm"
        variant="primary"
        className="self-start lg:ml-auto lg:self-auto"
        disabled={readOnly || !changed || !ready}
        onClick={onApply}
      >
        기본값으로 적용
      </Button>
    </div>
  );
}

function PriceRow({
  current,
  readOnly,
  onApply,
}: {
  current: PriceDefault;
  readOnly: boolean;
  onApply: (d: PriceDefault) => void;
}) {
  const [mode, setMode] = useState<PriceDefault['mode']>(current.mode);
  const [value, setValue] = useState<number | null>(current.value);
  useEffect(() => {
    setMode(current.mode);
    setValue(current.value);
  }, [current]);
  const next: PriceDefault = { mode, value: mode === 'no_discount' ? null : value };
  return (
    <Row<PriceDefault['mode']>
      title="견적가"
      now={describePriceDefault(current)}
      modes={(['fixed_discount', 'fixed_margin', 'no_discount'] as const).map((m) => ({
        value: m,
        label: (
          <Tooltip content={priceModeHint(m)}>
            <span>{PRICE_MODE[m].label}</span>
          </Tooltip>
        ),
      }))}
      mode={mode}
      onMode={setMode}
      value={value}
      onValue={setValue}
      unit={mode === 'no_discount' ? null : '%'}
      readOnly={readOnly}
      changed={JSON.stringify(next) !== JSON.stringify(current)}
      ready={mode === 'no_discount' || value != null}
      onApply={() => onApply(next)}
    />
  );
}

function FeeRow({
  kind,
  current,
  meta,
  readOnly,
  onApply,
}: {
  kind: FeeKind;
  current: FeeSetting;
  meta?: EstimateMeta;
  readOnly: boolean;
  onApply: (s: FeeSetting) => void;
}) {
  const [mode, setMode] = useState<FeeMode>(current.mode === 'inherit' ? 'none' : current.mode);
  const [value, setValue] = useState<number | null>(current.value);
  useEffect(() => {
    setMode(current.mode === 'inherit' ? 'none' : current.mode);
    setValue(current.value);
  }, [current]);
  const next: FeeSetting = { mode, value: mode === 'none' ? null : value };
  const presets =
    kind === 'logistics' && meta
      ? [
          { label: '통합', v: meta.defaults.integrated },
          { label: 'PB', v: meta.defaults.pb },
          { label: 'NB', v: meta.defaults.nb },
        ]
      : [];
  return (
    <Row<FeeMode>
      title={FEE_KIND[kind]}
      now={describeFee(current)}
      modes={(['rate', 'amount', 'none'] as FeeMode[]).map((m) => ({
        value: m,
        label: FEE_MODE[m],
      }))}
      mode={mode}
      onMode={setMode}
      value={value}
      onValue={setValue}
      unit={unitOf(mode)}
      extra={
        presets.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="t-body-13 text-fg-muted">프랜차이즈 기본값:</span>
            {presets.map((p) => (
              <Button
                key={p.label}
                size="sm"
                variant="secondary"
                disabled={readOnly}
                onClick={() => {
                  setMode('rate');
                  setValue(p.v);
                }}
              >
                {p.label} {p.v}%
              </Button>
            ))}
          </div>
        )
      }
      readOnly={readOnly}
      changed={JSON.stringify(next) !== JSON.stringify(current)}
      ready={mode === 'none' || value != null}
      onApply={() => onApply(next)}
    />
  );
}

export default function FeeDefaultsCard({
  draft,
  meta,
  readOnly,
  onFee,
  onPrice,
}: {
  draft: QuoteDraft;
  meta?: EstimateMeta;
  readOnly: boolean;
  onFee: (kind: FeeKind, s: FeeSetting) => void;
  onPrice: (d: PriceDefault) => void;
}) {
  return (
    <Card>
      <CardHeader
        title="견적서 기본값"
        subtitle="상품마다 '견적서 기본값'을 고른 줄은 모두 이 값을 따릅니다. 특정 상품만 바꾸려면 아래 표에서 체크합니다."
      />
      <div className="flex flex-col">
        <PriceRow current={priceDefaultOf(draft)} readOnly={readOnly} onApply={onPrice} />
        {(['logistics', 'incentive'] as FeeKind[]).map((k) => (
          <FeeRow
            key={k}
            kind={k}
            current={draft.feeDefaults[k]}
            meta={meta}
            readOnly={readOnly}
            onApply={(s) => onFee(k, s)}
          />
        ))}
      </div>
    </Card>
  );
}
