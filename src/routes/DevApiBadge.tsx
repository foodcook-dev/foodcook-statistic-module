import { useState, useSyncExternalStore } from 'react';
import { useLocation } from 'react-router-dom';
import { getApiLogs, subscribeApiLogs } from '@/libs/dev-api-monitor';

// 로컬 개발 환경 전용 플로팅 디버그 UI
const SERVERS = [
  { key: 'API', label: '대시보드 API', url: import.meta.env.VITE_API_URL as string },
  { key: 'ERP_API', label: 'ERP API', url: import.meta.env.VITE_ERP_BASE_URL as string },
  {
    key: 'TEST_ERP_API',
    label: 'TEST ERP API',
    url: import.meta.env.VITE_TEST_ERP_BASE_URL as string,
  },
];

// 페이지 경로 → 사용하는 서버 (src/libs/*-api.ts 기준)
const ROUTE_SERVERS: { prefix: string; server: string }[] = [
  { prefix: '/integrated', server: 'API' },
  { prefix: '/direct', server: 'API' },
  { prefix: '/consignment', server: 'API' },
  { prefix: '/dashboard', server: 'API' },
  { prefix: '/purchase/vegetable', server: 'ERP_API' },
  { prefix: '/user-management', server: 'ERP_API' },
  { prefix: '/partial-refund', server: 'ERP_API' },
];

const host = (url?: string) => {
  try {
    return new URL(url ?? '').host;
  } catch {
    return url || '-';
  }
};

export default function DevApiBadge() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const logs = useSyncExternalStore(subscribeApiLogs, getApiLogs);

  const currentKey = ROUTE_SERVERS.find((r) => pathname.startsWith(r.prefix))?.server;
  const current = SERVERS.find((s) => s.key === currentKey);

  return (
    <div className="fixed right-4 bottom-4 z-50 text-[12px]">
      {open && (
        <div className="bg-background border-border mb-2 w-[420px] rounded-md border shadow-lg">
          <div className="border-border flex items-center justify-between border-b px-3 py-2">
            <span className="font-medium">API 서버 (DEV)</span>
            <button onClick={() => setOpen(false)} className="text-contrast/50 hover:text-contrast">
              닫기
            </button>
          </div>

          <div className="border-border border-b px-3 py-2">
            {SERVERS.map((s) => (
              <div key={s.key} className="flex items-baseline gap-2 py-0.5">
                <span
                  className={`w-[96px] shrink-0 ${s.key === currentKey ? 'text-contrast font-medium' : 'text-contrast/60'}`}
                >
                  {s.key === currentKey ? '● ' : ''}
                  {s.label}
                </span>
                <span className="text-contrast/70 min-w-0 truncate" title={s.url}>
                  {s.url || '-'}
                </span>
              </div>
            ))}
            <p className="text-contrast/40 mt-1">● 현재 페이지({pathname})가 사용하는 서버</p>
          </div>

          <div className="max-h-[220px] overflow-y-auto px-3 py-2">
            <p className="text-contrast/50 mb-1">최근 요청</p>
            {logs.length === 0 && <p className="text-contrast/40">아직 요청이 없습니다.</p>}
            {logs.slice(0, 15).map((l) => (
              <div key={l.id} className="flex gap-2 py-0.5 tabular-nums">
                <span
                  className={`w-[28px] shrink-0 ${l.status === 'ERR' || l.status >= 400 ? 'text-red-500' : 'text-contrast/60'}`}
                >
                  {l.status}
                </span>
                <span className="text-contrast/60 w-[96px] shrink-0">{l.server}</span>
                <span className="min-w-0 truncate" title={`${l.method} ${l.url}`}>
                  {l.method} {l.url}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <button
        onClick={() => setOpen((v) => !v)}
        className="bg-background border-border ml-auto flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 shadow-md"
        title={current?.url}
      >
        <span className="text-contrast/50">API</span>
        <span className="font-medium">{current ? host(current.url) : '해당 없음'}</span>
      </button>
    </div>
  );
}
