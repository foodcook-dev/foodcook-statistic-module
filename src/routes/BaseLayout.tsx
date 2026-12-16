import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import DevNav from './DevNav';
import DevApiBadge from './DevApiBadge';

export default function BaseLayout() {
  // 개발 환경에서만 padding 및 이동 메뉴 적용
  const isDev = import.meta.env.DEV;

  const content = (
    <Suspense fallback={null}>
      <section className="h-full" style={isDev ? { padding: '64px' } : undefined}>
        <Outlet />
      </section>
    </Suspense>
  );

  if (!isDev) return content;

  return (
    <div className="flex h-full">
      <DevNav />
      <div className="min-w-0 flex-1">{content}</div>
      <DevApiBadge />
    </div>
  );
}
