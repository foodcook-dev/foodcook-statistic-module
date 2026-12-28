// ① 견적서 고르기 — 프랜차이즈 검색 → 견적서 카드
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';
import {
  Button,
  Card,
  CardHeader,
  Chip,
  EmptyState,
  KV,
  SearchInput,
  Skeleton,
} from '@foodcook/ui';
import { searchFranchises } from '../api/mock-api';

export default function EstimatePicker({ onPick }: { onPick: (estimateId: number) => void }) {
  const [keyword, setKeyword] = useState('');
  const [submitted, setSubmitted] = useState('');
  const q = useQuery({
    queryKey: ['qb', 'franchises', submitted],
    queryFn: () => searchFranchises(submitted),
  });

  return (
    <Card>
      <CardHeader
        title="고칠 프랜차이즈 견적서를 고릅니다"
        subtitle="이름을 넣고 Enter 를 누릅니다. 비워 두면 전체가 보입니다."
      />
      <form
        className="mb-5 flex max-w-xl gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setSubmitted(keyword);
        }}
      >
        <SearchInput
          size="lg"
          wrapClassName="flex-1"
          placeholder="예: 에스에이치"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          onClear={() => setKeyword('')}
        />
        <Button type="submit" size="lg" variant="primary">
          찾기
        </Button>
      </form>

      {q.isLoading ? (
        <Skeleton className="h-32 w-full" />
      ) : !q.data?.length ? (
        <EmptyState
          kind="noresult"
          title="찾는 프랜차이즈가 없습니다"
          description="이름을 다시 확인해 주십시오."
          compact
        />
      ) : (
        <div className="flex flex-col gap-4">
          {q.data.map((f) => (
            <section key={f.id} className="flex flex-col gap-3">
              <h3 className="t-heading-15 text-fg-strong">{f.name}</h3>
              <div className="tablet:grid-cols-2 desktop:grid-cols-3 grid gap-3">
                {f.estimates.map((e) => (
                  <div
                    key={e.id}
                    className="border-line-subtle bg-subtle flex flex-col gap-3 rounded border p-4"
                  >
                    <div className="flex items-center gap-2">
                      <span className="t-heading-15 text-fg-strong">견적서 #{e.id}</span>
                      <Chip tone="success">{e.statusLabel}</Chip>
                    </div>
                    <KV
                      dense
                      labelWidth={80}
                      rows={[
                        { label: '계약', value: e.contractType },
                        { label: '계약 기간', value: `${e.startDate} ~ ${e.endDate}` },
                        { label: '상품 수', value: `${e.productCount}개` },
                      ]}
                    />
                    <Button
                      variant="primary"
                      size="lg"
                      block
                      iconRight={ArrowRight}
                      onClick={() => onPick(e.id)}
                    >
                      이 견적서 고치기
                    </Button>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </Card>
  );
}
