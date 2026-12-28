// 헷갈리기 쉬운 점 — 정산하면서 자주 틀리는 것과 관련 페이지 링크
import { Link } from 'react-router';
import { ChevronRight } from 'lucide-react';
import { Card, Page, PageHeader } from '@foodcook/ui';
import { NOTES } from '../config/notes';

export default function NotesPage() {
  return (
    <Page>
      <PageHeader
        title="헷갈리기 쉬운 점"
        description="정산하면서 자주 틀리거나 물어보는 내용입니다."
      />
      <ul className="grid gap-3 lg:grid-cols-2">
        {NOTES.map((n, i) => (
          <li key={n.title}>
            <Card className="h-full">
              <div className="flex h-full flex-col gap-2">
                <p className="t-heading-15 text-fg-strong">
                  <span className="text-fg-brand-strong mr-1">{i + 1}.</span>
                  {n.title}
                </p>
                {n.body.map((b) => (
                  <p key={b} className="t-body-14 text-fg-body">
                    {b}
                  </p>
                ))}
                <Link
                  to={n.to}
                  className="t-body-13 text-fg-link hover:text-fg-link-hover mt-auto inline-flex items-center gap-0.5 self-start pt-1 font-semibold"
                >
                  {n.linkLabel}
                  <ChevronRight size={14} aria-hidden />
                </Link>
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </Page>
  );
}
