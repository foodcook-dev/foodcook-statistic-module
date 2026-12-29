// 상품명 + 묶음상품 뱃지 — 표의 상품 칸에서 같이 쓴다
import { Chip } from '@foodcook/ui';
import { FLAG } from '../config/labels';

export default function BundleName({ name, bundle }: { name: string; bundle: boolean }) {
  if (!bundle) return <>{name}</>;
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <span>{name}</span>
      <Chip tone="brand" title={FLAG.bundle.help}>
        {FLAG.bundle.label}
      </Chip>
    </span>
  );
}
