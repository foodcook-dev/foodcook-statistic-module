// ② 위쪽 — 이 브랜드 정산 규칙(물류수수료 · 매출장려금 · 정성 브랜드). 한 줄 요약으로 접어 두고 눌러서 펼친다
// 규칙 원본은 정산 백과사전 — 각 칸에 백과사전 링크(새 탭)를 단다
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

const Empty = ({ children }: { children: ReactNode }) => (
  <p className="t-body-13 text-fg-muted">{children}</p>
);

function KVRow({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="t-body-13 flex items-baseline justify-between gap-2">
      <span className="text-fg-muted shrink-0">{label}</span>
      <span className="text-fg-strong text-right font-semibold">{children}</span>
    </div>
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

export default function BrandRulesCard({ rules }: { rules: BrandRuleSummary | null }) {
  const [open, setOpen] = useState(false);
  const lg = rules?.logistics;
  const ic = rules?.incentive;
  const js = rules?.jangsung;

  /** 접었을 때 한 줄 요약 */
  const summary: { label: string; value: string }[] = rules
    ? [
        {
          label: T.logistics.title,
          value: lg ? `${lg.items.length}개 상품 · ${T.where.franchise}` : T.jangsung.noValue,
        },
        {
          label: T.incentive.title,
          value: ic ? `${T.incentive.baseRate} ${ic.baseRate}%` : T.jangsung.noValue,
        },
        ...(js
          ? [
              {
                label: T.jangsung.title,
                value: [
                  js.pbMargin != null ? `장한 몫 ${js.pbMargin}%` : null,
                  js.nbRate != null ? `NB ${js.nbRate}%` : null,
                ]
                  .filter(Boolean)
                  .join(' · '),
              },
            ]
          : []),
      ]
    : [];

  return (
    <Card>
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <span className="t-heading-15 text-fg-strong">
            <Term help={T.titleHelp}>{T.title}</Term>
          </span>
          {rules ? (
            <dl className="flex min-w-0 flex-1 flex-wrap items-center gap-x-5 gap-y-1">
              {summary.map((it) => (
                <div key={it.label} className="flex items-baseline gap-1.5">
                  <dt className="t-body-13 text-fg-muted">{it.label}</dt>
                  <dd className="t-body-14 text-fg-strong font-semibold">{it.value}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <span className="flex min-w-0 flex-1 items-center gap-2">
              <Chip tone="neutral">{T.none}</Chip>
              <span className="t-caption-12 text-fg-muted">{T.noneHelp}</span>
            </span>
          )}
          {rules && (
            <Button
              size="sm"
              variant="secondary"
              iconRight={open ? ChevronUp : ChevronDown}
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
            >
              {open ? T.close : T.open}
            </Button>
          )}
        </div>

        {rules && open && (
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
            <Section
              title={T.logistics.title}
              help={T.logistics.term}
              path={rules.guidePath.logistics}
            >
              {lg ? (
                <>
                  <KVRow label={T.logistics.target}>{lg.target}</KVRow>
                  <KVRow label={T.logistics.where}>{lg.where}</KVRow>
                  <ItemList items={lg.items} label={T.logistics.items} help={T.logistics.term} />
                  <Notes notes={lg.notes} />
                </>
              ) : (
                <Empty>{js ? T.logistics.emptyJangsung : T.logistics.empty}</Empty>
              )}
            </Section>

            <Section
              title={T.incentive.title}
              help={T.incentive.term}
              path={rules.guidePath.incentive}
            >
              {ic ? (
                <>
                  <KVRow
                    label={<Term help={T.incentive.baseRateHelp}>{T.incentive.baseRate}</Term>}
                  >
                    {ic.baseRate}% · {T.incentive.payDay(ic.payDay)}
                  </KVRow>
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
                  <Notes notes={ic.notes} />
                </>
              ) : (
                <Empty>{js?.nbRate != null ? T.incentive.emptyJangsung : T.incentive.empty}</Empty>
              )}
            </Section>

            <Section
              title={T.jangsung.title}
              help={T.jangsung.term}
              path={rules.guidePath.jangsung}
            >
              {js ? (
                <>
                  <KVRow
                    label={
                      js.pbMargin != null ? (
                        <Term help={T.jangsung.pbMarginHelp(js.pbMargin)}>
                          {T.jangsung.pbMargin}
                        </Term>
                      ) : (
                        T.jangsung.pbMargin
                      )
                    }
                  >
                    {js.pbMargin != null ? `${js.pbMargin}%` : T.jangsung.noValue}
                  </KVRow>
                  <KVRow
                    label={
                      js.nbRate != null ? (
                        <Term help={T.jangsung.nbRateHelp(js.nbRate)}>{T.jangsung.nbRate}</Term>
                      ) : (
                        T.jangsung.nbRate
                      )
                    }
                  >
                    {js.nbRate != null ? `${js.nbRate}%` : T.jangsung.noValue}
                  </KVRow>
                  <ItemList
                    items={js.nbRateOverrides}
                    label={T.jangsung.overrides}
                    help={T.incentive.ratePayHelp}
                  />
                  <Notes notes={js.notes} />
                </>
              ) : (
                <Empty>{T.jangsung.empty}</Empty>
              )}
            </Section>
          </div>
        )}
      </div>
    </Card>
  );
}
