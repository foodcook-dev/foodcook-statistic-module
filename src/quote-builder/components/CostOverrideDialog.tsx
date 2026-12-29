// 정산가 지정하기 — 전용상품(본사 정산) · 실제 원가(ERP 그대로 / 손질비 포함 계산) · 본사에 보여 주는 매입가
// 입력하는 동안 1개 원가와 "장한에 더 남는 돈"을 바로 계산해 보여 준다. 마진은 실제 원가로 계산한다.
import { useState } from 'react';
import { Button, FormField, Modal, NumberInput, RadioGroup, Toggle, Tooltip } from '@foodcook/ui';
import { Info } from 'lucide-react';
import { yieldCost } from '@/settlement-guide/libs/pb-calc';
import { COST_TERM } from '../config/labels';
import type { CostOverrideDraft, QuoteLine } from '../types';

const won = (v: number | null) => (v == null ? '–' : `${v.toLocaleString('ko-KR')}원`);

function Term({ label, help }: { label: string; help: string }) {
  return (
    <Tooltip content={help}>
      <span tabIndex={0} className="inline-flex items-center gap-1">
        {label}
        <Info className="text-fg-muted size-3.5" aria-hidden />
      </span>
    </Tooltip>
  );
}

export default function CostOverrideDialog({
  line,
  readOnly,
  onClose,
  onApply,
}: {
  line: QuoteLine | null;
  readOnly: boolean;
  onClose: () => void;
  onApply: (id: number, patch: Partial<QuoteLine>) => void;
}) {
  return (
    <Modal
      open={!!line?.costOverride}
      onOpenChange={(o) => !o && onClose()}
      title={line ? `정산가 지정하기 · ${line.name}` : ''}
      description={line?.costOverride?.memo}
      size="md"
    >
      {line?.costOverride && (
        <Form
          key={line.id}
          line={line}
          c={line.costOverride}
          readOnly={readOnly}
          onClose={onClose}
          onApply={onApply}
        />
      )}
    </Modal>
  );
}

function Form({
  line,
  c: init,
  readOnly,
  onClose,
  onApply,
}: {
  line: QuoteLine;
  c: CostOverrideDraft;
  readOnly: boolean;
  onClose: () => void;
  onApply: (id: number, patch: Partial<QuoteLine>) => void;
}) {
  const [c, setC] = useState(init);
  const [settleOwn, setSettleOwn] = useState(init.settle != null);
  const set = (p: Partial<CostOverrideDraft>) => setC((v) => ({ ...v, ...p }));
  const actual = c.how === 'yield' ? yieldCost(c) : c.erpCost;
  const settle = settleOwn ? c.settle : actual;
  const gap = actual != null && settle != null ? settle - actual : null;

  return (
    <div className="flex flex-col gap-5">
      <Toggle
        checked={c.exclusive}
        onChange={(v) => set({ exclusive: v })}
        disabled={readOnly}
        label={<Term label={COST_TERM.exclusive.label} help={COST_TERM.exclusive.help} />}
      />

      <FormField
        as="div"
        label={<Term label={COST_TERM.actual.label} help={COST_TERM.actual.help} />}
      >
        <RadioGroup
          value={c.how}
          onChange={(v) => set({ how: v })}
          disabled={readOnly}
          options={[
            {
              value: 'erp',
              label: `ERP 매입가 그대로 (${c.erpCost == null ? 'ERP 에 없음' : won(c.erpCost)})`,
            },
            { value: 'yield', label: COST_TERM.yield.label },
          ]}
        />
      </FormField>

      {c.how === 'yield' && (
        <div className="border-line-subtle flex flex-col gap-3 rounded-md border p-3">
          <p className="t-caption-12 text-fg-muted">{COST_TERM.yield.help}</p>
          <div className="grid gap-3 sm:grid-cols-3">
            <FormField label={`원물값${c.rawLabel ? `(${c.rawLabel})` : ''}`}>
              <NumberInput
                value={c.rawCost}
                onValueChange={(v) => set({ rawCost: v })}
                placeholder="예: 400,000"
                suffix="원"
                disabled={readOnly}
              />
            </FormField>
            <FormField label="손질비">
              <NumberInput
                value={c.processingCost}
                onValueChange={(v) => set({ processingCost: v })}
                placeholder="예: 100,000"
                suffix="원"
                disabled={readOnly}
              />
            </FormField>
            <FormField label="나온 개수">
              <NumberInput
                value={c.units}
                onValueChange={(v) => set({ units: v })}
                placeholder="예: 50"
                suffix="개"
                disabled={readOnly}
              />
            </FormField>
          </div>
          <p className="t-body-14 text-fg-strong">
            1개 원가 = ({won(c.rawCost)} + {won(c.processingCost)}) ÷ {c.units ?? '–'}개 ={' '}
            <b>{actual == null ? '값을 모두 넣으면 계산됩니다' : won(actual)}</b>
          </p>
        </div>
      )}

      <FormField
        as="div"
        label={<Term label={COST_TERM.settle.label} help={COST_TERM.settle.help} />}
        hint={
          gap
            ? `1개당 ${won(gap)}이 장한에 더 남습니다(본사 지급액이 그만큼 줄어듭니다).`
            : settleOwn && c.settle == null
              ? '본사 정산 때 보여 줄 1개 매입가를 넣습니다.'
              : '실제 원가와 같으면 본사 지급액도 실제 원가로 계산합니다.'
        }
      >
        <RadioGroup
          value={settleOwn ? 'own' : 'same'}
          onChange={(v) => setSettleOwn(v === 'own')}
          disabled={readOnly}
          options={[
            { value: 'same', label: `실제 원가와 같음 (${won(actual)})` },
            { value: 'own', label: '따로 입력' },
          ]}
        />
        {settleOwn && (
          <NumberInput
            wrapClassName="mt-2 w-48"
            value={c.settle}
            onValueChange={(v) => set({ settle: v })}
            placeholder="예: 36,000"
            suffix="원"
            disabled={readOnly}
          />
        )}
      </FormField>

      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>
          {readOnly ? '닫기' : '취소'}
        </Button>
        {!readOnly && (
          <Button
            onClick={() => {
              onApply(line.id, {
                purchase: actual,
                costOverride: { ...c, settle: settleOwn ? c.settle : null },
              });
              onClose();
            }}
          >
            적용
          </Button>
        )}
      </div>
    </div>
  );
}
