// 유의사항 · 데이터 기준
import { Card, CardHeader } from '@foodcook/ui';
import { won } from '@/settlement-guide/libs/pb-calc';
import { NOTICES } from '../config/labels';
import type { MarginMeta } from '../types';

export default function NoticeCard({ meta }: { meta?: MarginMeta }) {
  return (
    <Card>
      <CardHeader
        title="유의사항 · 계산 기준"
        subtitle={
          meta &&
          `${meta.source} · 기준일 ${meta.baseDate} · 덤프 ${meta.dumpedAt} · 판매 ${won(meta.sourceLines.sale)}줄 · 환불 ${won(meta.sourceLines.refund)}줄`
        }
      />
      <ul className="t-body-14 text-fg-body flex list-disc flex-col gap-1.5 pl-5">
        {NOTICES.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ul>
    </Card>
  );
}
