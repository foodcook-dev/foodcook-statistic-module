// 시안 B — 탭 3개(요약 · 품목별 마진 · 확인 필요). 고른 탭은 ?tab= 에 남는다
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { Banner, Card, CardHeader, EmptyState, Tabs } from '@foodcook/ui';
import BrandMarginTable from '../components/BrandMarginTable';
import CheckLists from '../components/CheckLists';
import TrunkSummary from '../components/TrunkSummary';
import HowToRead from '../components/HowToRead';
import KpiTiles from '../components/KpiTiles';
import SegmentCompare from '../components/SegmentCompare';
import MarginFilters from '../components/MarginFilters';
import MarginWaterfall from '../components/MarginWaterfall';
import NoticeCard from '../components/NoticeCard';
import ProductMarginTable from '../components/ProductMarginTable';
import ProductReceiptDrawer from '../components/ProductReceiptDrawer';
import type { ViewRow } from '../api/types';
import { useMarginPage } from '../hooks/useMarginPage';
import { useProductTable } from '../hooks/useProductTable';

type Tab = 'summary' | 'products' | 'check';
const TABS: Tab[] = ['summary', 'products', 'check'];

export default function PageB() {
  const [params, setParams] = useSearchParams();
  const tab: Tab = TABS.includes(params.get('tab') as Tab) ? (params.get('tab') as Tab) : 'summary';
  const setTab = (t: Tab) => {
    const next = new URLSearchParams(params);
    next.set('tab', t);
    setParams(next, { replace: true });
  };

  const [open, setOpen] = useState<ViewRow>();
  const {
    filters,
    setFilters,
    query,
    tableOptions,
    ready,
    meta: metaRes,
    summary,
    missing,
    loading,
    error,
    trunkStoreBrand,
    trunkStoreOk,
  } = useMarginPage();
  const table = useProductTable(query, tableOptions, ready);
  const meta = metaRes?.meta ?? undefined;

  if (missing)
    return (
      <Banner tone="info">
        목데이터가 없습니다. 담당 개발자에게 rows.json · meta.json · orders.json 을 받아
        src/janghan-margin/mock/ 에 넣어 주십시오(매장 · 주문 실데이터라 git 에 올리지 않습니다).
      </Banner>
    );
  if (error) return <Banner tone="error">목데이터를 불러오지 못했습니다.</Banner>;
  if (loading || !summary || !metaRes)
    return <EmptyState kind="nodata" title="불러오는 중입니다" />;

  const checkCount =
    summary.checkCounts.cost + summary.checkCounts.loss + summary.checkCounts.special;

  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      {/* 필터 카드 — 넓은 화면에서 스크롤해도 맨 위에 붙어 있다(styles.css .jm-sticky-top) */}
      <div className="jm-sticky-top">
        <Card padded={false} className="flex flex-col gap-2 px-4 py-3 lg:px-5">
          <MarginFilters
            filters={filters}
            onChange={setFilters}
            brands={summary.brandOptions}
            brandGroups={metaRes.brandGroups}
            othersReady={metaRes.othersReady}
            showTableOptions={tab === 'products'}
          />
          {meta && (
            <p className="t-caption-12 text-fg-muted">
              12월 {meta.period30[0]} ~ {meta.period30[1]} · 최근 7일 {meta.period7[0]} ~{' '}
              {meta.period7[1]} · 필터는 세 탭에 같이 적용됩니다.
            </p>
          )}
        </Card>
      </div>

      <Tabs
        value={tab}
        onChange={(v) => setTab(v as Tab)}
        items={[
          { value: 'summary', label: '요약' },
          { value: 'products', label: '품목별 마진', count: table.unfilteredTotal },
          { value: 'check', label: '확인 필요', count: checkCount },
        ]}
      />

      {tab === 'summary' && (
        <>
          <SegmentCompare segments={metaRes.segments} filters={filters} onChange={setFilters} />
          <KpiTiles t30={summary.t30} t7={summary.t7} />
          <div className="flex flex-col gap-2">
            <MarginWaterfall t={summary.t30} height={320} />
            <HowToRead />
          </div>
          <Card padded={false}>
            <div className="px-5 pt-4">
              <CardHeader
                title="브랜드별 12월 순마진"
                count={`${summary.brands.length}개`}
                subtitle="행을 누르면 그 브랜드의 품목별 마진 탭으로 넘어갑니다."
              />
            </div>
            <BrandMarginTable
              brands={summary.brands}
              selected={filters.brand}
              // 위 선택에서 이미 고른 브랜드를 눌러도 풀지 않고 품목별 마진 탭으로 넘어간다
              onSelect={(brand) => {
                setFilters({ ...filters, brand });
                setTab('products');
              }}
            />
          </Card>
        </>
      )}

      {tab === 'products' && (
        <Card padded={false}>
          <div className="px-5 pt-4">
            <CardHeader
              title="품목별 마진"
              count={table.unfilteredTotal == null ? undefined : `${table.unfilteredTotal}개`}
              subtitle="1개당은 지금 견적서 판매가 기준, 7일 · 12월 순마진은 실제 판매금액 기준입니다. 행을 누르면 계산 내역이 열립니다."
            />
          </div>
          <ProductMarginTable
            table={table}
            onOpen={setOpen}
            selectedKey={open?.key}
            maxHeight={760}
          />
        </Card>
      )}

      {tab === 'check' && (
        <>
          {meta && (
            <TrunkSummary
              meta={meta}
              t30={summary.t30}
              brand={filters.brand}
              storeBrand={trunkStoreBrand}
              storeOk={trunkStoreOk}
              storeNames={metaRes.storeNames}
            />
          )}
          <CheckLists
            query={query}
            summary={summary}
            maxHeight={420}
            onOpen={setOpen}
            selectedKey={open?.key}
          />
          <NoticeCard meta={meta} />
        </>
      )}

      <ProductReceiptDrawer view={open} onClose={() => setOpen(undefined)} />
    </div>
  );
}
