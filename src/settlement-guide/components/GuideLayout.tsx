// 정산 백과사전 바깥 틀 — 위 막대(제목 · 메뉴 · 검색 · 테마) + 본문
import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import { BookOpen, Moon, Sun } from 'lucide-react';
import { Chip, IconButton, Page } from '@foodcook/ui';
import { BASE_MONTH, NAV } from '../config/labels';
import BrandSearch from './BrandSearch';

type Theme = 'light' | 'dark';

// 견적서(QuoteLayout)와 같은 방식 — 폴더를 격리하려고 가져오지 않고 같은 코드로 둔다
function useTheme() {
  const [theme, setTheme] = useState<Theme>(
    () => (document.documentElement.dataset.theme as Theme) || 'light',
  );
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('sg.theme', theme);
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

export default function GuideLayout() {
  const [theme, setTheme] = useTheme();
  const { pathname } = useLocation();

  // 메뉴를 옮기면 맨 위에서 시작한다
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);

  const link = ({ isActive }: { isActive: boolean }) =>
    `t-body-14 inline-flex min-h-touch shrink-0 items-center border-b-2 px-1 font-semibold whitespace-nowrap ${
      isActive ? 'border-line-brand text-fg-strong' : 'border-transparent text-fg-muted'
    }`;

  return (
    <div data-sg-shell="" className="bg-canvas text-fg-default min-h-screen p-3 lg:p-16">
      <Page className="gap-4 lg:gap-6">
        <header className="border-line-subtle bg-surface z-30 rounded-md border lg:sticky lg:top-0">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2 lg:px-5">
            <div className="flex items-center gap-2">
              <BookOpen size={18} className="text-fg-brand-strong" aria-hidden />
              <span className="t-heading-16 text-fg-strong whitespace-nowrap">정산 백과사전</span>
              <Chip tone="neutral" variant="outline" title="이 시점 기준으로 정리한 내용입니다">
                {BASE_MONTH} 기준
              </Chip>
            </div>
            <div className="flex w-full items-center gap-2 lg:ml-auto lg:w-auto">
              <BrandSearch />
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
            aria-label="정산 백과사전 메뉴"
            className="border-line-subtle flex scrollbar-none gap-5 overflow-x-auto border-t px-4 lg:px-5"
          >
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={'end' in n} className={link}>
                {n.label}
              </NavLink>
            ))}
          </nav>
        </header>
        <Outlet />
      </Page>
    </div>
  );
}
