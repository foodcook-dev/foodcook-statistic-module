import { NavLink } from 'react-router-dom';
import { Switch } from '@/components/ui/switch';
import { useTheme } from '@/components/modules/theme-provider';

// 로컬 개발 환경 전용 페이지 이동 메뉴.
const DEV_LINKS = [
  { label: '매입사 대시보드', to: '/integrated' },
  { label: '매출 대시보드 (main)', to: '/dashboard/main' },
  { label: '매출 대시보드 (sales)', to: '/dashboard/sales' },
  { label: '야채 매입', to: '/purchase/vegetable' },
  { label: '사용자 관리', to: '/user-management' },
  { label: '부분 환불', to: '/partial-refund' },
];

export default function DevNav() {
  const { theme, setTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <nav className="bg-background border-border sticky top-0 flex h-screen w-[200px] shrink-0 flex-col border-r py-4 text-[13px]">
      <p className="text-contrast/40 mb-2 px-4 text-[11px] font-medium tracking-wider">DEV MENU</p>
      {DEV_LINKS.map(({ label, to }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            `border-l-2 px-4 py-2 transition-colors ${
              isActive
                ? 'border-primary bg-foreground text-contrast font-medium'
                : 'text-contrast/70 hover:bg-foreground hover:text-contrast border-transparent'
            }`
          }
        >
          {label}
        </NavLink>
      ))}
      {/* 테마 테스트: 실제 배포에서는 부모 창의 THEME_CHANGE 메시지로 변경된다. */}
      <label className="border-border mt-auto flex cursor-pointer items-center justify-between border-t px-4 pt-3">
        <span className="text-contrast/70">다크 모드</span>
        <Switch checked={isDark} onCheckedChange={(v) => setTheme(v ? 'dark' : 'light')} />
      </label>
    </nav>
  );
}
