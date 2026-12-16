import { ColDef } from 'ag-grid-community';
import { Check, X } from 'lucide-react';
import { UserRow } from './row-structure';
import { formatShortDateTime } from '@/utils/date';

interface VerificationBadgeProps {
  verified: boolean;
}

export function VerificationBadge({ verified }: VerificationBadgeProps) {
  const colorClasses = verified ? 'bg-background text-emerald-500' : 'bg-background text-slate-600';
  return (
    <span className={`inline-flex rounded-full px-1 py-1 ${colorClasses}`}>
      {verified ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
    </span>
  );
}

const PLATFORM_COLORS: Record<string, string> = {
  식자재쿡: '#fe5c2b',
  브랜드쿡: '#569a43',
};

export function PlatformBadge({ value }: { value?: string }) {
  if (!value) return null;
  const color = PLATFORM_COLORS[value];
  if (!color) return <span>{value}</span>;
  return (
    <span
      className="inline-flex h-5 items-center rounded-full px-2 text-[11px] leading-none font-medium"
      style={{ color, backgroundColor: `${color}1a`, boxShadow: `inset 0 0 0 1px ${color}40` }}
    >
      {value}
    </span>
  );
}

export const columnDefs: ColDef<UserRow>[] = [
  {
    headerName: 'ID',
    field: 'id',
    flex: 0.5,
    headerClass: 'centered',
    cellStyle: { textAlign: 'center' },
  },
  {
    headerName: '사용자 ID',
    field: 'username',
    cellRenderer: (params: any) => (
      <span className="inline-flex items-center gap-1.5">
        {params.value}
        {params.data?.is_deleted && (
          <span className="inline-flex h-5 items-center rounded-full bg-red-500/10 px-2 text-[11px] leading-none font-medium text-red-500 ring-1 ring-red-500/25">
            비활성화
          </span>
        )}
      </span>
    ),
  },
  { headerName: '닉네임', field: 'nickname' },
  { headerName: '상호명', field: 'b_nm' },
  { headerName: '프랜차이즈', field: 'franchise_display' },
  { headerName: '이메일', field: 'email' },
  { headerName: '연락처', field: 'phone_num' },
  {
    headerName: '플랫폼',
    field: 'platform_display',
    flex: 0.7,
    headerClass: 'centered',
    cellRenderer: (params: any) => <PlatformBadge value={params.value} />,
    cellStyle: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    },
  },
  {
    headerName: '사업자인증',
    field: 'is_sales_verified',
    flex: 0.7,
    headerClass: 'centered',
    cellRenderer: (params: any) => <VerificationBadge verified={params.value} />,
    cellStyle: {
      textAlign: 'center',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    },
  },
  {
    headerName: '본인인증',
    field: 'is_nice_verified',
    flex: 0.7,
    headerClass: 'centered',
    cellRenderer: (params: any) => <VerificationBadge verified={params.value} />,
    cellStyle: {
      textAlign: 'center',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    },
  },
  {
    headerName: '가입일',
    field: 'date_joined',
    valueFormatter: (params) => formatShortDateTime(params.value),
  },
];
