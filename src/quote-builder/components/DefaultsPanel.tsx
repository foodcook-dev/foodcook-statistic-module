// ② 위쪽 — 견적서 기본값 · 수수료 계산 규칙을 한 줄 요약으로 접어 두고, 눌러서 펼친다
// 펼치면 기존 카드(CalcRuleCard · FeeDefaultsCard)를 그대로 보여 준다. 접어 두면 상품 표가 첫 화면에 올라온다.
import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Button, Card, Chip, Tooltip } from '@foodcook/ui';
import { L, SETTINGS_LABEL } from '../config/labels';
import { priceDefaultOf } from '../libs/calc';
import { describeFee, describePriceDefault } from '../libs/diff';
import type {
  CalcSettings,
  EstimateMeta,
  FeeKind,
  FeeSetting,
  PriceDefault,
  QuoteCalc,
  QuoteDraft,
  SalesData,
} from '../types';
import CalcRuleCard from './CalcRuleCard';
import FeeDefaultsCard from './FeeDefaultsCard';

export default function DefaultsPanel({
  draft,
  calc,
  meta,
  sales,
  policy,
  isApprover,
  readOnly,
  onPreview,
  onFee,
  onPrice,
}: {
  draft: QuoteDraft;
  calc: QuoteCalc;
  meta?: EstimateMeta;
  sales?: SalesData;
  policy?: CalcSettings;
  isApprover: boolean;
  readOnly: boolean;
  onPreview: (s: CalcSettings) => void;
  onFee: (kind: FeeKind, s: FeeSetting) => void;
  onPrice: (d: PriceDefault) => void;
}) {
  const [open, setOpen] = useState(false);
  const st = draft.settings;
  const previewing = !!policy && (st.basis !== policy.basis || st.rounding !== policy.rounding);
  const items: { label: string; value: string }[] = [
    { label: L.price, value: describePriceDefault(priceDefaultOf(draft)) },
    { label: L.logistics, value: describeFee(draft.feeDefaults.logistics) },
    { label: L.incentive, value: describeFee(draft.feeDefaults.incentive) },
    {
      label: '% 계산',
      value: `${SETTINGS_LABEL.basis[st.basis]} · ${SETTINGS_LABEL.rounding[st.rounding]}`,
    },
  ];

  return (
    <>
      <Card>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <Tooltip content="상품마다 '기본값'을 고른 줄은 모두 이 값을 따릅니다. 예) 물류수수료 3% 이면 견적가 9,400원 상품에 290원이 붙습니다(10원 올림).">
            <span
              tabIndex={0}
              className="t-heading-15 text-fg-strong underline decoration-dotted underline-offset-4"
            >
              견적서 기본값
            </span>
          </Tooltip>
          <dl className="flex min-w-0 flex-1 flex-wrap items-center gap-x-5 gap-y-1">
            {items.map((it) => (
              <div key={it.label} className="flex items-baseline gap-1.5">
                <dt className="t-body-13 text-fg-muted">{it.label}</dt>
                <dd className="t-body-14 text-fg-strong font-semibold">{it.value}</dd>
              </div>
            ))}
            {previewing && <Chip tone="pending">규칙 미리보기 중</Chip>}
          </dl>
          <Button
            size="sm"
            variant="secondary"
            iconRight={open ? ChevronUp : ChevronDown}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? '접기' : readOnly ? '자세히 보기' : '기본값 바꾸기'}
          </Button>
        </div>
      </Card>
      {open && (
        <>
          <FeeDefaultsCard
            draft={draft}
            meta={meta}
            readOnly={readOnly}
            onFee={onFee}
            onPrice={onPrice}
          />
          <CalcRuleCard
            draft={draft}
            calc={calc}
            sales={sales}
            policy={policy}
            isApprover={isApprover}
            onPreview={onPreview}
          />
        </>
      )}
    </>
  );
}
