// 장한 마진 대시보드 바깥 틀 — 위 막대(제목 · 기준일 · 시안 전환 · 테마) + 본문
import { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router';
import { ChevronRight, Moon, Sun, Wallet } from 'lucide-react';
import { Chip, IconButton, Page } from '@foodcook/ui';
import { GUIDE_LINK, NAV } from '../config/labels';

type Theme = 'light' | 'dark';

// 백과사전(GuideLayout)과 같은 방식 — 테마 키만 다르다
function useTheme() {
  const [theme, setTheme] = useState<Theme>(
    () => (document.documentElement.dataset.theme as Theme) || 'light',
  );
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('jm.theme', theme);
  }, [theme]);
  // 부모 창(관리자)의 THEME_CHANGE 메시지도 따른다
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.source !== window.parent) return;
      const { type, theme: t } = (e.data ?? {}) as { type?: string; theme?: string };
      if (type === 'THEME_CHANGE' && (t === 'light' || t === 'dark')) setTheme(t);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);
  return [theme, setTheme] as const;
}

export default function MarginLayout() {
  const [theme, setTheme] = useTheme();
  const link = ({ isActive }: { isActive: boolean }) =>
    `t-body-14 inline-flex min-h-touch shrink-0 items-center border-b-2 px-1 font-semibold whitespace-nowrap ${
      isActive ? 'border-line-brand text-fg-strong' : 'border-transparent text-fg-muted'
    }`;

  return (
    <div data-jm-shell="" className="bg-canvas text-fg-default min-h-screen p-3 lg:p-10">
      <Page className="gap-4 lg:gap-6">
        <header className="border-line-subtle bg-surface rounded-md border">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2 lg:px-5">
            <div className="flex items-center gap-2">
              <Wallet size={18} className="text-fg-brand-strong" aria-hidden />
              <span className="t-heading-16 text-fg-strong whitespace-nowrap">
                장한유통 상품별 마진
              </span>
              <Chip
                tone="warning"
                variant="outline"
                title="ERP 추출 자료로 만든 가상 대시보드입니다"
              >
                시안 · 목데이터
              </Chip>
            </div>
            <div className="ml-auto">
              <IconButton
                size="sm"
                variant="ghost"
                icon={theme === 'dark' ? Sun : Moon}
                label={theme === 'dark' ? '밝은 화면' : '어두운 화면'}
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              />
            </div>
          </div>
          <nav
            aria-label="시안 고르기"
            className="border-line-subtle flex scrollbar-none gap-5 overflow-x-auto border-t px-4 lg:px-5"
          >
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} className={link}>
                {n.label}
              </NavLink>
            ))}
          </nav>
          <div className="border-line-subtle t-body-13 text-fg-muted flex flex-wrap items-center gap-x-2 border-t px-4 py-2 lg:px-5">
            <span>{GUIDE_LINK.question}</span>
            <a
              href={GUIDE_LINK.href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-fg-brand-strong inline-flex items-center gap-0.5 font-semibold hover:underline"
            >
              {GUIDE_LINK.label}
              <ChevronRight size={14} aria-hidden />
            </a>
          </div>
        </header>
        <Outlet />
      </Page>
    </div>
  );
}
