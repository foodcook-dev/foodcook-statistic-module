// 시안 A — 한 화면에 요약 · 브랜드별 · 품목별 · 확인 필요 · 유의사항을 모두 보여 준다
import { useRef, useState } from 'react';
import { Banner, Card, CardHeader, EmptyState } from '@foodcook/ui';
import BrandMarginTable from '../components/BrandMarginTable';
import CheckLists from '../components/CheckLists';
import TrunkSummary from '../components/TrunkSummary';
import HowToRead from '../components/HowToRead';
import KpiTiles from '../components/KpiTiles';
import MarginFilters from '../components/MarginFilters';
import MarginWaterfall from '../components/MarginWaterfall';
import NoticeCard from '../components/NoticeCard';
import ProductMarginTable from '../components/ProductMarginTable';
import ProductReceiptDrawer from '../components/ProductReceiptDrawer';
import { DEFAULT_FILTERS, useMarginData, type ViewRow } from '../hooks/useMarginData';

export default function PageA() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const productsRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<ViewRow>();
  const { meta, missing, loading, error, result, brandOptions, brandGroups, trunkStoreBrand } =
    useMarginData(filters);

  if (missing)
    return (
      <Banner tone="info">
        목데이터가 없습니다. 담당 개발자에게 rows.json · meta.json · orders.json 을 받아
        src/janghan-margin/mock/ 에 넣어 주십시오(매장 · 주문 실데이터라 git 에 올리지 않습니다).
      </Banner>
    );
  if (error) return <Banner tone="error">목데이터를 불러오지 못했습니다.</Banner>;
  if (loading || !result) return <EmptyState kind="nodata" title="불러오는 중입니다" />;

  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      {/* 필터 카드 — 넓은 화면에서 스크롤해도 맨 위에 붙어 있다(styles.css .jm-sticky-top) */}
      <div className="jm-sticky-top">
        <Card padded={false} className="flex flex-col gap-2 px-4 py-3 lg:px-5">
          <MarginFilters
            filters={filters}
            onChange={setFilters}
            brands={brandOptions}
            brandGroups={brandGroups}
          />
          {meta && (
            <p className="t-caption-12 text-fg-muted">
              12월 {meta.period30[0]} ~ {meta.period30[1]} · 최근 7일 {meta.period7[0]} ~{' '}
              {meta.period7[1]} · 매입가 있는 장한유통 상품만 합계에 넣습니다.
            </p>
          )}
        </Card>
      </div>

      <KpiTiles t30={result.t30} t7={result.t7} />

      <div className="flex flex-col gap-2">
        <MarginWaterfall t={result.t30} />
        <HowToRead />
      </div>

      <Card padded={false}>
        <div className="px-5 pt-4">
          <CardHeader
            title="브랜드별 12월 순마진"
            count={`${result.brands.length}개`}
            subtitle="행을 누르면 그 브랜드로 걸러진 아래 품목 표로 내려갑니다. 브랜드를 풀려면 위에서 「브랜드 전체」를 고릅니다."
          />
        </div>
        <BrandMarginTable
          brands={result.brands}
          selected={filters.brand}
          // 위 선택에서 이미 고른 브랜드를 눌러도 풀지 않는다 — 그 브랜드로 거르고 아래 품목 표로 내려간다
          onSelect={(brand) => {
            setFilters({ ...filters, brand });
            productsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
          maxHeight={360}
        />
      </Card>

      <div ref={productsRef} className="jm-scroll-target">
        <Card padded={false}>
          <div className="px-5 pt-4">
            <CardHeader
              title="품목별 마진"
              count={`${result.table.length}개`}
              subtitle="1개당은 지금 견적서 판매가 기준, 7일 · 12월 순마진은 실제 판매금액 기준입니다. 행을 누르면 계산 내역이 열립니다."
            />
          </div>
          <ProductMarginTable rows={result.table} onOpen={setOpen} selectedKey={open?.key} />
        </Card>
      </div>

      <div className="flex flex-col gap-2">
        <h2 className="t-heading-18 text-fg-strong">확인 필요</h2>
        {meta && (
          <TrunkSummary
            meta={meta}
            t30={result.t30}
            brand={filters.brand}
            storeBrand={trunkStoreBrand}
          />
        )}
        <CheckLists check={result.check} maxHeight={300} onOpen={setOpen} selectedKey={open?.key} />
      </div>

      <NoticeCard meta={meta} />

      <ProductReceiptDrawer view={open} onClose={() => setOpen(undefined)} />
    </div>
  );
}
