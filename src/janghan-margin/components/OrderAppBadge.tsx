// 주문 앱 뱃지 — 브랜드쿡 연한 초록 · 식자재쿡 연한 primary(brand-tint). 모양은 cook-ui Chip(md)과 같다
import { ORDER_APP_CLASS } from '../config/labels';

export default function OrderAppBadge({ app }: { app: string }) {
  return (
    <span
      className={`t-micro-11 inline-flex h-5 shrink-0 items-center rounded-full px-2 font-semibold whitespace-nowrap ${
        ORDER_APP_CLASS[app] ?? 'bg-neutral-bg text-neutral-fg'
      }`}
    >
      {app}
    </span>
  );
}
