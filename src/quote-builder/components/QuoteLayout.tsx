// 견적서 프로토타입 바깥 틀 — 위 막대(메뉴 · 보기 전환 · 테마) + 본문
import { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router';
import { Moon, RotateCcw, Sun } from 'lucide-react';
import { Chip, ConfirmModal, CountBadge, IconButton, Page, Segmented, Tooltip } from '@foodcook/ui';
import { useIsMobile } from '@foodcook/ui/hooks';
import { useQueryClient } from '@tanstack/react-query';
import { resetDemo } from '../api/mock-api';
import { useApprovals } from '../hooks/useQuoteData';
import { useQuoteEditor } from '../hooks/useQuoteEditor';
import type { Role } from '../types';

type Theme = 'light' | 'dark';

function useTheme() {
  const [theme, setTheme] = useState<Theme>(
    () => (document.documentElement.dataset.theme as Theme) || 'light',
  );
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('qb.theme', theme);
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

export default function QuoteLayout() {
  const mobile = useIsMobile();
  const [theme, setTheme] = useTheme();
  const role = useQuoteEditor((s) => s.role);
  const setRole = useQuoteEditor((s) => s.setRole);
  const pendingCount = (useApprovals().data ?? []).filter((a) => a.status === 'pending').length;
  const qc = useQueryClient();
  // 마지막으로 연 견적서로 돌아간다(결재함에서 "견적서 작성"을 눌렀을 때)
  const lastEstimate = useQuoteEditor((s) => s.draft?.estimateId);
  const [resetOpen, setResetOpen] = useState(false);

  const reset = async () => {
    setResetOpen(false);
    await resetDemo();
    useQuoteEditor.setState({ draft: null, saved: null, step: 1 });
    await qc.invalidateQueries({ queryKey: ['qb'] });
    await qc.resetQueries({ queryKey: ['qb'] });
  };

  const link = ({ isActive }: { isActive: boolean }) =>
    `t-body-14 inline-flex min-h-touch items-center gap-1 border-b-2 px-1 font-semibold ${
      isActive ? 'border-line-brand text-fg-strong' : 'border-transparent text-fg-muted'
    }`;

  return (
    // iframe 안에서 기존 화면(BaseLayout)처럼 바깥 여백 64px — 개발 · 배포 모두
    // 헤더와 본문이 같은 폭 틀(Page — 1920 이상에서 1600 중앙)을 같이 쓴다
    <div data-qb-shell="" className="bg-canvas text-fg-default min-h-screen p-3 lg:p-16">
      <Page className="gap-4 lg:gap-6">
        <header className="border-line-subtle bg-surface z-30 rounded-md border lg:sticky lg:top-0">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2 lg:h-12 lg:flex-nowrap lg:px-5 lg:py-0">
            <nav className="flex items-center gap-5">
              <NavLink
                to={{ pathname: '/', search: lastEstimate ? `?estimate=${lastEstimate}` : '' }}
                end
                className={link}
              >
                견적서 작성
              </NavLink>
              <NavLink to="/approvals" className={link}>
                결재함
                <CountBadge n={pendingCount} tone="pending" />
              </NavLink>
            </nav>
            <div className="flex w-full items-center gap-2 lg:ml-auto lg:w-auto lg:gap-3">
              <Tooltip content="프로토타입 시연용입니다. 실제로는 로그인한 계정의 권한으로 정해집니다.">
                <span tabIndex={0} className="hidden lg:inline">
                  <Chip tone="neutral" variant="outline">
                    목업 전용
                  </Chip>
                </span>
              </Tooltip>
              <Segmented<Role>
                size="sm"
                className="mr-auto lg:mr-0"
                aria-label="보기 전환"
                value={role}
                onChange={setRole}
                items={[
                  { value: 'writer', label: mobile ? '작성자' : '작성자(직원 A)' },
                  { value: 'approver', label: mobile ? '관리자' : '관리자(관리자 B)' },
                ]}
              />
              <IconButton
                size="sm"
                variant="ghost"
                icon={theme === 'dark' ? Sun : Moon}
                label={theme === 'dark' ? '밝은 화면' : '어두운 화면'}
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              />
              <IconButton
                size="sm"
                variant="ghost"
                icon={RotateCcw}
                label="시연 데이터 초기화"
                onClick={() => setResetOpen(true)}
              />
            </div>
          </div>
        </header>
        <Outlet />
      </Page>
      <ConfirmModal
        open={resetOpen}
        onOpenChange={setResetOpen}
        title="시연 데이터를 처음 상태로 되돌리시겠습니까?"
        description="작성 중 내용과 결재 기록이 모두 지워집니다."
        confirmLabel="처음 상태로"
        tone="danger"
        onConfirm={reset}
      />
    </div>
  );
}
