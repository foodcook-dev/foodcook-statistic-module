// 견적서 작성(직원) — ① 고르기 → ② 가격 · 물류수수료 · 장려금(한 표) → ③ 확인하고 결재 요청
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { ArrowLeft, ArrowRight, Save } from 'lucide-react';
import {
  Banner,
  Button,
  Card,
  Chip,
  ErrorState,
  Num,
  Page,
  PageHeader,
  Skeleton,
  Steps,
  toast,
} from '@foodcook/ui';
import { dateTime } from '@foodcook/ui/lib/format';
import { useIsMobile } from '@foodcook/ui/hooks';
import EstimateTable from '../components/EstimateTable';
import BrandRulesCard from '../components/BrandRulesCard';
import DefaultsPanel from '../components/DefaultsPanel';
import MoreInfoSection from '../components/MoreInfoSection';
import PriceStep, { type PriceFilter } from '../components/PriceStep';
import ReviewStep from '../components/ReviewStep';
import { APPROVAL_STATUS, L, STEPS } from '../config/labels';
import {
  useApplied,
  useDraftQuery,
  useEstimateApproval,
  useEstimateMeta,
  useSales,
  useSaveDraft,
  useSubmitApproval,
} from '../hooks/useQuoteData';
import { useQuoteEditor, useUnsaved } from '../hooks/useQuoteEditor';
import { brandRulesForQuote } from '@/settlement-guide/libs/brand-rules';
import { isDirectQuote } from '../libs/brand-defaults';
import { calcQuote } from '../libs/calc';
import { diffDrafts, draftsEqual } from '../libs/diff';

export default function EditorPage() {
  const [params, setParams] = useSearchParams();
  const estimateId = Number(params.get('estimate')) || null;
  const navigate = useNavigate();

  const meta = useEstimateMeta(estimateId);
  const applied = useApplied(estimateId);
  const draftQ = useDraftQuery(estimateId);
  const sales = useSales();
  const { pending, latest, loading: approvalsLoading } = useEstimateApproval(estimateId);
  const save = useSaveDraft();
  const submit = useSubmitApproval();

  const s = useQuoteEditor();
  const mobile = useIsMobile();
  const unsaved = useUnsaved();
  const [filter, setFilter] = useState<PriceFilter>('all');

  // 서버(목업) 작성 중 내용을 편집 상태로 올린다 — 다른 견적서로 바꿨을 때만
  useEffect(() => {
    if (draftQ.data && s.draft?.estimateId !== draftQ.data.estimateId) s.load(draftQ.data);
  }, [draftQ.data, s]);

  const draft = s.draft?.estimateId === estimateId ? s.draft : null;
  const calc = useMemo(() => (draft ? calcQuote(draft, sales.data) : null), [draft, sales.data]);
  const diff = useMemo(
    () => (draft && applied.data ? diffDrafts(applied.data, draft, sales.data) : null),
    [draft, applied.data, sales.data],
  );

  // 계산 규칙 미리보기는 관리자 보기에서만 — 작성자 보기로 오면 지금 규칙(적용 중)으로 되돌린다
  const policy = applied.data?.settings;
  useEffect(() => {
    if (s.role === 'approver' || !draft || !policy) return;
    if (draft.settings.basis !== policy.basis || draft.settings.rounding !== policy.rounding)
      s.setSettings(policy);
  }, [s, draft, policy]);

  // 이 브랜드 정산 규칙(정산 백과사전) — 규칙 카드 · 줄 칩 · 정성 PB 나누기가 같이 쓴다
  const metaData = meta.data;
  const rules = useMemo(
    () => (metaData ? brandRulesForQuote(metaData.franchiseName, metaData.id) : null),
    [metaData],
  );

  const rejected = !pending && latest?.status === 'rejected' ? latest : null;
  const comments = useMemo(() => rejected?.lineComments ?? {}, [rejected]);

  // 결재함에서 넘어옴 — ?line=상품 id(그 행으로) · ?requested=1(수정 요청 상품만)
  const [focus, setFocus] = useState<{ id: number; n: number } | null>(null);
  const lineParam = params.get('line');
  const requestedParam = params.get('requested');
  // 같은 주소를 한 번만 처리한다(스토어 · 주소 갱신이 다시 효과를 부르지 않게)
  const handledJump = useRef<string | null>(null);
  useEffect(() => {
    if (!lineParam && !requestedParam) {
      handledJump.current = null;
      return;
    }
    if (!draft || approvalsLoading) return;
    const key = `${lineParam}|${requestedParam}`;
    if (handledJump.current === key) return;
    handledJump.current = key;
    const requestedIds = Object.keys(comments).map(Number);
    const id = lineParam ? Number(lineParam) : requestedIds[0];
    const line = draft.lines.find((l) => l.id === id);
    const inRequested = requestedIds.includes(id) && line?.mode !== 'hidden';
    useQuoteEditor.getState().setStep(1);
    setFilter(inRequested ? 'requested' : 'all');
    if (line) setFocus({ id, n: Date.now() });
    const next = new URLSearchParams(params);
    next.delete('line');
    next.delete('requested');
    setParams(next, { replace: true });
  }, [draft, approvalsLoading, lineParam, requestedParam, comments, params, setParams]);
  const isApprover = s.role === 'approver';
  const readOnly = !!pending || isApprover;
  const status = pending
    ? 'pending'
    : rejected && !unsaved && draftsEqual(draft, rejected.proposed)
      ? 'rejected'
      : draft && applied.data && !draftsEqual(draft, applied.data)
        ? 'draft'
        : 'applied';

  // 견적서를 고르기 전 — ① 단계
  if (!estimateId)
    return (
      <Page>
        <PageHeader
          title="견적서 고르기"
          description="고칠 견적서를 표에서 누릅니다. 3단계로 끝나고, 관리자가 승인해야 적용됩니다."
        />
        {!mobile && <Steps steps={STEPS} current={0} />}
        <EstimateTable
          selectedId={s.draft?.estimateId}
          onPick={(id) => {
            useQuoteEditor.setState({ step: 1 });
            setParams({ estimate: String(id) });
          }}
        />
      </Page>
    );

  if (meta.error || draftQ.error)
    return (
      <Page>
        <ErrorState
          error={meta.error ?? draftQ.error}
          onRetry={() => navigate('/')}
          title="견적서를 불러오지 못했습니다"
        />
      </Page>
    );

  if (!draft || !calc || !meta.data)
    return (
      <Page>
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-96 w-full" />
      </Page>
    );

  const st = APPROVAL_STATUS[status];
  const doSave = async () => {
    await save.mutateAsync(draft);
    s.markSaved();
    toast.success('임시 저장했습니다', {
      body: '아직 적용되지 않았습니다. 결재 요청 후 승인되면 적용됩니다.',
    });
  };
  const headerActions = (
    <>
      <Button variant="secondary" onClick={() => setParams({})}>
        다른 견적서
      </Button>
      <Button
        variant="secondary"
        icon={Save}
        loading={save.isPending}
        disabled={!unsaved || readOnly}
        disabledReason={
          readOnly
            ? '지금은 고칠 수 없는 상태입니다'
            : !unsaved
              ? '저장할 변경이 없습니다'
              : undefined
        }
        onClick={doSave}
      >
        임시 저장
      </Button>
    </>
  );

  return (
    <Page>
      <PageHeader
        breadcrumb={[{ label: '견적서 고르기', to: '/' }]}
        title={`${meta.data.franchiseName} 견적서 #${meta.data.id}`}
        description={`${meta.data.contractType} · 계약 기간 ${meta.data.startDate} ~ ${meta.data.endDate} · 상품 ${meta.data.productCount}개`}
        chips={
          <Chip tone={st.tone} size="lg">
            {st.label}
          </Chip>
        }
        actions={mobile ? undefined : headerActions}
      />

      {mobile && <div className="flex flex-wrap gap-2">{headerActions}</div>}

      {pending && (
        <Banner tone="info">
          {dateTime(pending.requestedAt)}에 결재를 요청했습니다. 관리자가 승인하면 적용되고, 그
          전까지는 고칠 수 없습니다.
          {isApprover && (
            <>
              {' '}
              <button
                type="button"
                className="font-semibold underline"
                onClick={() => navigate(`/approvals/${pending.id}`)}
              >
                결재하러 가기
              </button>
            </>
          )}
        </Banner>
      )}
      {rejected && (
        <Banner
          tone="error"
          action={
            Object.keys(comments).length ? (
              <button
                type="button"
                onClick={() => {
                  s.setStep(1);
                  setFilter('requested');
                }}
              >
                수정 요청된 상품만 보기
              </button>
            ) : undefined
          }
        >
          관리자가 반려했습니다: <b>{rejected.rejectReason}</b>
          {Object.keys(comments).length > 0 && ` · 고칠 상품 ${Object.keys(comments).length}개`}
        </Banner>
      )}
      {!pending && isApprover && (
        <Banner tone="info">
          관리자 보기입니다. 견적서는 작성자가 고치고, 관리자는 결재함에서 승인 · 반려합니다.
        </Banner>
      )}
      {latest?.status === 'approved' && status === 'applied' && (
        <Banner tone="success">{dateTime(latest.decidedAt)}에 승인되어 적용 중입니다.</Banner>
      )}

      {/* 늘 보이는 작은 합계 줄 */}
      {mobile && (
        <div className="border-line-subtle bg-surface sticky top-0 z-20 flex h-11 items-center justify-between gap-3 rounded-md border px-3">
          <span className="t-caption-12 text-fg-brand-strong whitespace-nowrap">
            {L.monthlyBill}{' '}
            <Num
              value={calc.totals.quote.final}
              unit="원"
              strong
              className="t-body-14 text-fg-brand-strong"
            />
          </span>
          <span className="t-caption-12 text-fg-brand-strong whitespace-nowrap">
            {L.margin}{' '}
            <Num
              value={calc.totals.quote.marginRate}
              unit="%"
              digits={1}
              strong
              className="t-body-14 text-fg-brand-strong"
            />
          </span>
        </div>
      )}
      <Card className="lg:sticky lg:top-12 lg:z-20">
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
          {mobile ? (
            <p className="t-body-14 text-fg-strong">
              <span className="text-fg-brand-strong font-semibold">
                {s.step + 1}/{STEPS.length}단계
              </span>{' '}
              {STEPS[s.step]}
            </p>
          ) : (
            <Steps steps={STEPS} current={s.step} className="min-w-0 flex-1" />
          )}
          <div className="hidden flex-wrap items-center gap-x-3 gap-y-1 lg:flex">
            <span className="flex items-baseline gap-2">
              <span className="t-body-13 text-fg-brand-strong">{L.monthlyBill}</span>
              <Num
                value={calc.totals.quote.final}
                unit="원"
                strong
                className="t-heading-18 text-fg-brand-strong"
              />
            </span>
            <span className="flex items-baseline gap-2">
              <span className="t-body-13 text-fg-brand-strong">{L.margin}</span>
              <Num
                value={calc.totals.quote.marginRate}
                unit="%"
                digits={1}
                strong
                className="t-heading-18 text-fg-brand-strong"
              />
            </span>
            {calc.errorCount > 0 && (
              <Chip tone="error" dot>
                {L.needsFix} {calc.errorCount}
              </Chip>
            )}
            {unsaved && !readOnly && <Chip tone="brand">저장 안 한 변경 있음</Chip>}
          </div>
        </div>
      </Card>

      {s.step === 1 && (
        <>
          <DefaultsPanel
            draft={draft}
            calc={calc}
            meta={meta.data}
            sales={sales.data}
            policy={applied.data?.settings}
            isApprover={isApprover}
            readOnly={readOnly}
            onPreview={(st) => s.setSettings(st)}
            onFee={s.setFeeDefault}
            onPrice={s.setPriceDefault}
          />
          <BrandRulesCard rules={rules} direct={isDirectQuote(meta.data.franchiseName)} />
          <PriceStep
            draft={draft}
            base={applied.data}
            calc={calc}
            readOnly={readOnly}
            comments={comments}
            filter={filter}
            onFilter={setFilter}
            onChange={s.updateLine}
            onFees={s.setFees}
            onPriceModes={s.setPriceModes}
            focusLine={focus}
            rules={rules}
            franchise={meta.data.franchiseName}
          />
          <MoreInfoSection draft={draft} calc={calc} meta={meta.data} sales={sales.data} />
        </>
      )}
      {s.step === 2 && (
        <>
          <ReviewStep
            calc={calc}
            diff={diff}
            readOnly={readOnly}
            submitting={submit.isPending}
            franchiseName={meta.data.franchiseName}
            comments={comments}
            onFixIssues={() => {
              s.setStep(1);
              setFilter('issues');
            }}
            onSubmit={async (memo) => {
              try {
                await submit.mutateAsync({
                  draft,
                  memo,
                  requester: '직원 A',
                  franchiseName: meta.data!.franchiseName,
                });
                s.markSaved();
                toast.success('결재를 요청했습니다', { body: '관리자가 승인하면 적용됩니다.' });
              } catch (e) {
                toast.error('결재 요청을 하지 못했습니다', { body: (e as Error).message });
              }
            }}
          />
        </>
      )}

      <div className="flex items-center justify-between">
        {s.step > 1 ? (
          <Button
            size="lg"
            variant="secondary"
            icon={ArrowLeft}
            onClick={() => s.setStep(s.step - 1)}
          >
            이전: {STEPS[s.step - 1]}
          </Button>
        ) : (
          <span />
        )}
        {s.step < STEPS.length - 1 && (
          <Button
            size="lg"
            variant="primary"
            iconRight={ArrowRight}
            onClick={() => s.setStep(s.step + 1)}
          >
            다음: {STEPS[s.step + 1]}
          </Button>
        )}
      </div>
    </Page>
  );
}
