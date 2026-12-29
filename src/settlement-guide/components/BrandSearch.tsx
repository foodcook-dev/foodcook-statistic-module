// 위 막대 검색 — 브랜드 이름으로 걸린 정산을 모두, 용어는 뜻 한 줄을 보여 준다
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { Chip, SearchInput } from '@foodcook/ui';
import { useBrandSearch } from '../hooks/useBrandSearch';

const KIND_TONE = {
  파트너사: 'info',
  물류수수료: 'warning',
  매출장려금: 'success',
  '정성유통 브랜드 정산': 'pending',
} as const;

export default function BrandSearch() {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const ref = useRef<HTMLDivElement>(null);
  const { brands, terms } = useBrandSearch(query);
  const empty = !brands.length && !terms.length;

  const go = (to: string) => {
    setOpen(false);
    setQuery('');
    navigate(to);
  };

  return (
    <div
      ref={ref}
      className="relative mr-auto w-full lg:mr-0 lg:w-80"
      onBlur={(e) => {
        // 결과 안을 누르는 동안은 닫지 않는다
        if (!ref.current?.contains(e.relatedTarget as Node)) setOpen(false);
      }}
      onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
    >
      <SearchInput
        size="sm"
        wrapClassName="w-full"
        placeholder="브랜드 · 용어 검색 (예: 수국칼, 매출제외)"
        aria-label="브랜드 · 용어 검색"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onClear={() => setQuery('')}
      />
      {open && query.trim() && (
        <div className="border-line-subtle bg-surface absolute top-full right-0 left-0 z-40 mt-1 max-h-96 overflow-y-auto rounded-md border p-2 shadow-lg lg:left-auto lg:w-md">
          {empty && (
            <p className="t-body-13 text-fg-muted px-2 py-4 text-center">
              찾는 브랜드 · 용어가 없습니다. 담당자에게 확인 부탁드립니다.
            </p>
          )}
          {!!brands.length && (
            <section aria-label="브랜드">
              <p className="t-caption-12 text-fg-muted px-2 pt-1 pb-1">브랜드</p>
              <ul className="flex flex-col gap-1">
                {brands.map((b) => (
                  <li key={b.name} className="border-line-subtle rounded-sm border p-2">
                    <p className="t-body-14 text-fg-strong mb-1 font-semibold">{b.name}</p>
                    <ul className="flex flex-col">
                      {b.hits.map((h, i) => (
                        <li key={i}>
                          <button
                            type="button"
                            className="hover:bg-row-hover flex w-full items-start gap-2 rounded-sm px-1 py-1 text-left"
                            onClick={() => go(h.to)}
                          >
                            <Chip tone={KIND_TONE[h.kind]}>{h.kind}</Chip>
                            <span className="t-body-13 text-fg-body">{h.summary}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {!!terms.length && (
            <section aria-label="용어" className="mt-2">
              <p className="t-caption-12 text-fg-muted px-2 pt-1 pb-1">용어</p>
              <ul className="flex flex-col">
                {terms.map((t) => (
                  <li key={t.id}>
                    <button
                      type="button"
                      className="hover:bg-row-hover flex w-full flex-col rounded-sm px-2 py-1.5 text-left"
                      onClick={() => go(`/?term=${t.id}`)}
                    >
                      <span className="t-body-14 text-fg-strong font-semibold">{t.word}</span>
                      <span className="t-body-13 text-fg-muted">{t.meaning}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
