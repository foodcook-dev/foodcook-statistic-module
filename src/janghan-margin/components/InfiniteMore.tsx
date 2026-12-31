// 무한 스크롤 꼬리 — 표 아래 「더 보기」 버튼(남은 개수 · 불러오는 중) + 화면에 보이면 다음 페이지를 부르는 감시점(sentinel)
// 감시 기준(IntersectionObserver root)은 두 가지다.
//  - scrollIn 이 없으면: 표가 페이지(또는 드로어) 스크롤로 보이는 경우 — 버튼 위 감시점을 화면(viewport) 기준으로 본다.
//  - scrollIn 이 있으면: 표에 maxHeight 내부 스크롤이 있는 경우 — scrollIn 안의 DataTable 스크롤 상자를 root 로,
//    표의 마지막 행을 감시점으로 본다(바깥 감시점을 화면 기준으로 보면 표 밑이 늘 보여서 전부 불러 버린다).
import { useEffect, useRef, type RefObject } from 'react';
import { Button } from '@foodcook/ui';
import { won } from '@/settlement-guide/libs/pb-calc';

/** 감시점이 이만큼 가까워지면 미리 부른다 */
const ROOT_MARGIN = '0px 0px 160px 0px';

/** scrollIn 안의 DataTable 스크롤 상자 — cook-ui DataTable 바깥 div(overflow-auto · maxHeight) */
function tableScroller(wrap: HTMLElement | null) {
  if (!wrap) return null;
  return (
    wrap.querySelector<HTMLElement>('[data-tour="table"]') ??
    (wrap.firstElementChild as HTMLElement | null)
  );
}

export default function InfiniteMore({
  hasNextPage,
  isFetchingNextPage,
  fetchNextPage,
  loaded,
  total,
  error,
  scrollIn,
  watch,
  resetKey,
  unit = '개',
}: {
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => unknown;
  /** 지금까지 불러온 줄 수 — 늘 때마다 감시를 다시 건다 */
  loaded: number;
  /** 거른 뒤 전체 줄 수 */
  total: number;
  /** 다음 페이지를 부르다 실패했는지 — 실패하면 자동으로 다시 부르지 않고 버튼만 둔다 */
  error?: boolean;
  /** 표를 감싼 div — 표에 maxHeight 내부 스크롤이 있을 때 넘긴다 */
  scrollIn?: RefObject<HTMLElement | null>;
  /** 바뀌면 감시를 다시 건다 — 정렬 · 거르기로 행이 통째로 바뀔 때(보통 행 배열을 넘긴다) */
  watch?: unknown;
  /** 바뀌면 표 안 스크롤을 맨 위로 — 정렬 · 거르기를 바꾸면 첫 줄부터 다시 본다(scrollIn 일 때만) */
  resetKey?: string;
  /** 남은 개수 단위 */
  unit?: string;
}) {
  const sentinel = useRef<HTMLDivElement>(null);
  // 콜백은 늘 최신 값으로 — 감시는 loaded 가 바뀔 때만 다시 건다
  const latest = useRef({ hasNextPage, isFetchingNextPage, fetchNextPage, error });
  useEffect(() => {
    latest.current = { hasNextPage, isFetchingNextPage, fetchNextPage, error };
  });

  // 조건이 바뀌면 표 안 스크롤을 맨 위로 — 그대로 두면 맨 아래 감시점이 바로 보여 새 조건으로 여러 페이지를 연달아 부른다
  useEffect(() => {
    const root = scrollIn ? tableScroller(scrollIn.current) : null;
    if (root) root.scrollTop = 0;
  }, [resetKey, scrollIn]);

  useEffect(() => {
    if (!hasNextPage || error) return;
    const root = scrollIn ? tableScroller(scrollIn.current) : null;
    const target = scrollIn
      ? (root?.querySelector<HTMLElement>('tbody > tr:last-child') ?? null)
      : sentinel.current;
    if (!target || (scrollIn && !root)) return;
    const io = new IntersectionObserver(
      (entries) => {
        const s = latest.current;
        if (entries.some((e) => e.isIntersecting) && s.hasNextPage && !s.isFetchingNextPage)
          s.fetchNextPage();
      },
      { root, rootMargin: ROOT_MARGIN },
    );
    io.observe(target);
    return () => io.disconnect();
    // 새 페이지가 붙으면(loaded) · 다 불러오면(hasNextPage) · 불러오기가 끝나면 다시 건다 — 다시 걸면 지금 보이는지 바로 알려 준다
  }, [loaded, hasNextPage, isFetchingNextPage, error, scrollIn, watch]);

  const remaining = Math.max(0, total - loaded);
  return (
    <>
      {!scrollIn && <div ref={sentinel} aria-hidden className="h-px" />}
      {hasNextPage && (
        <div className="flex flex-col items-center gap-1 px-5 py-3">
          <Button
            size="sm"
            variant="secondary"
            loading={isFetchingNextPage}
            onClick={() => fetchNextPage()}
          >
            {isFetchingNextPage ? '불러오는 중입니다' : `더 보기 (남은 ${won(remaining)}${unit})`}
          </Button>
          {error && (
            <span className="t-caption-12 text-fg-muted">
              더 불러오지 못했습니다. 다시 눌러 주십시오.
            </span>
          )}
        </div>
      )}
    </>
  );
}
