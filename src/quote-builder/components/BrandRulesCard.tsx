// ② 위쪽 — 이 브랜드 정산 규칙. 백과사전 규칙으로 견적서 기본값 · 상품별 값을 채웠다는 요약 + 예외 목록 + 백과사전 링크
// 견적서를 새로 만들면 바뀌는 값이라 규칙 설명은 백과사전에 두고, 여기에는 무엇을 넣었는지와 예외만 적는다
import { useState, type ReactNode } from 'react';
import { ChevronDown, ChevronUp, ExternalLink } from 'lucide-react';
import { Button, Card, Chip, Num, Tooltip } from '@foodcook/ui';
import { BRAND_RULE } from '../config/labels';
import type { BrandRuleSummary, RuleItem } from '@/settlement-guide/libs/brand-rules';

const T = BRAND_RULE;

/** 점선 밑줄 + 툴팁 — 용어 풀이 */
function Term({ children, help }: { children: ReactNode; help: string }) {
  return (
    <Tooltip content={help}>
      <span tabIndex={0} className="underline decoration-dotted underline-offset-4">
        {children}
      </span>
    </Tooltip>
  );
}

function GuideLink({ path }: { path?: string }) {
  if (!path) return null;
  return (
    <a
      href={`guide.html#${path}`}
      target="_blank"
      rel="noopener noreferrer"
      className="t-caption-12 text-fg-brand-strong inline-flex items-center gap-1 font-semibold hover:underline"
    >
      {T.guide}
      <ExternalLink size={12} aria-hidden />
    </a>
  );
}

const itemValue = (i: RuleItem) =>
  i.amount != null ? <Num value={i.amount} unit="원" /> : i.rate != null ? `${i.rate}%` : null;

/** 상품 목록 — 4개까지 보이고 나머지는 "외 N개" 툴팁 */
function ItemList({ items, label, help }: { items: RuleItem[]; label: string; help: string }) {
  if (!items.length) return null;
  const head = items.slice(0, 4);
  const rest = items.slice(4);
  return (
    <div className="flex flex-col gap-1">
      <span className="t-caption-12 text-fg-muted">
        <Term help={help}>{label}</Term> {T.incentive.count(items.length)}
      </span>
      <ul className="flex flex-col gap-0.5">
        {head.map((i) => (
          <li key={i.productNo} className="t-body-13 flex items-baseline justify-between gap-2">
            <span className="text-fg-body min-w-0 truncate" title={`#${i.productNo} ${i.name}`}>
              {i.name}
            </span>
            <span className="text-fg-strong shrink-0 font-semibold">{itemValue(i)}</span>
          </li>
        ))}
      </ul>
      {rest.length > 0 && (
        <Tooltip content={rest.map((i) => i.name).join(' · ')}>
          <span
            tabIndex={0}
            className="t-caption-12 text-fg-muted w-fit underline decoration-dotted"
          >
            {T.more(rest.length)}
          </span>
        </Tooltip>
      )}
    </div>
  );
}

function Section({
  title,
  help,
  path,
  children,
}: {
  title: string;
  help: string;
  path?: string;
  children: ReactNode;
}) {
  return (
    <section className="border-line-subtle flex min-w-0 flex-col gap-2 rounded-md border p-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="t-body-14 text-fg-strong font-semibold">
          <Term help={help}>{title}</Term>
        </h3>
        <GuideLink path={path} />
      </div>
      {children}
    </section>
  );
}

const Notes = ({ notes }: { notes: string[] }) =>
  notes.length ? (
    <ul className="t-caption-12 text-fg-muted flex list-disc flex-col gap-0.5 pl-4">
      {notes.map((n) => (
        <li key={n}>{n}</li>
      ))}
    </ul>
  ) : null;

export default function BrandRulesCard({
  rules,
  direct = false,
}: {
  rules: BrandRuleSummary | null;
  /** 직영점 견적서 — 물류수수료를 넣지 않았다 */
  direct?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const lg = rules?.logistics;
  const ic = rules?.incentive;
  const js = rules?.jangsung;

  /** 견적서 기본값 · 상품별 값으로 넣은 것 — 한 줄 요약 */
  const applied: string[] = rules
    ? [
        ic && ic.baseRate > 0
          ? T.applied.incentive(ic.baseRate)
          : js?.nbRate != null
            ? T.applied.nbRate(js.nbRate)
            : T.applied.noIncentive,
        lg ? (direct ? T.applied.logisticsDirect : T.applied.logistics(lg.items.length)) : null,
        js?.pbMargin != null ? T.applied.pb(js.pbMargin) : null,
      ].filter((v): v is string => !!v)
    : [];

  /** 예외(상품별로 기본값과 다르게 넣은 것) 개수 */
  const exceptionCount =
    (lg && !direct ? lg.items.length : 0) +
    (ic ? ic.perUnit.length + ic.ratePay.length + ic.excluded.length : 0) +
    (js ? js.nbRateOverrides.length : 0);
  const notes = [...(lg?.notes ?? []), ...(ic?.notes ?? []), ...(js?.notes ?? [])];
  const mainGuide =
    rules?.guidePath.incentive ?? rules?.guidePath.jangsung ?? rules?.guidePath.logistics;

  return (
    <Card>
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <span className="t-heading-15 text-fg-strong">
            <Term help={T.titleHelp}>{T.title}</Term>
          </span>
          {rules ? (
            <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
              <span className="t-body-13 text-fg-muted">{T.appliedLabel}</span>
              <span className="t-body-14 text-fg-strong font-semibold">{applied.join(' · ')}</span>
              {exceptionCount > 0 && <Chip tone="info">{T.exceptionCount(exceptionCount)}</Chip>}
            </span>
          ) : (
            <span className="flex min-w-0 flex-1 items-center gap-2">
              <Chip tone="neutral">{T.none}</Chip>
              <span className="t-caption-12 text-fg-muted">{T.noneHelp}</span>
            </span>
          )}
          {rules && <GuideLink path={mainGuide} />}
          {rules && (exceptionCount > 0 || notes.length > 0) && (
            <Button
              size="sm"
              variant="secondary"
              iconRight={open ? ChevronUp : ChevronDown}
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
            >
              {open ? T.close : T.openExceptions}
            </Button>
          )}
        </div>

        {rules && open && (
          <div className="flex flex-col gap-3">
            <p className="t-caption-12 text-fg-muted">{T.exceptionIntro}</p>
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
              {lg && !direct && lg.items.length > 0 && (
                <Section
                  title={T.logistics.title}
                  help={T.logistics.term}
                  path={rules.guidePath.logistics}
                >
                  <ItemList items={lg.items} label={T.logistics.items} help={T.logistics.term} />
                </Section>
              )}
              {ic && ic.perUnit.length + ic.ratePay.length + ic.excluded.length > 0 && (
                <Section
                  title={T.incentive.title}
                  help={T.incentive.term}
                  path={rules.guidePath.incentive}
                >
                  <ItemList
                    items={ic.perUnit}
                    label={T.incentive.perUnit}
                    help={T.incentive.perUnitHelp}
                  />
                  <ItemList
                    items={ic.ratePay}
                    label={T.incentive.ratePay}
                    help={T.incentive.ratePayHelp}
                  />
                  <ItemList
                    items={ic.excluded}
                    label={T.incentive.excluded}
                    help={T.incentive.excludedHelp}
                  />
                </Section>
              )}
              {js && js.nbRateOverrides.length > 0 && (
                <Section
                  title={T.jangsung.title}
                  help={T.jangsung.term}
                  path={rules.guidePath.jangsung}
                >
                  <ItemList
                    items={js.nbRateOverrides}
                    label={T.jangsung.overrides}
                    help={T.incentive.ratePayHelp}
                  />
                </Section>
              )}
            </div>
            {notes.length > 0 && (
              <div className="flex flex-col gap-1">
                <span className="t-caption-12 text-fg-strong font-semibold">{T.notesTitle}</span>
                <Notes notes={notes} />
              </div>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}
