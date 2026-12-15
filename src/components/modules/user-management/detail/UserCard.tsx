import { useNavigate } from 'react-router-dom';
import { Pencil } from 'lucide-react';
import dayjs from 'dayjs';
import { VerificationBadge } from '@/components/modules/user-management/detail/VerificationBadge';
import { InfoRow } from './InfoRow';
import { UserDetailResponse } from '@/types/user-management';
import { formatShortDateTime } from '@/utils/date';

export default function UserCard({ userId, data }: { userId: string; data: UserDetailResponse }) {
  const navigate = useNavigate();
  const formatWon = (amount?: number | null) => `${(amount ?? 0).toLocaleString()}원`;
  const formatPhone = (num: string) => num?.replace(/^(\d{3})(\d{4})(\d{4})$/, '$1-$2-$3');

  return (
    <div className="bg-background border-border overflow-hidden rounded-md border">
      <div className="border-border bg-foreground flex h-[80px] items-center gap-3.5 border-b pr-3 pl-5">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="text-contrast text-md truncate font-medium">{data.username}</p>
            <button
              onClick={() => navigate(`/user-management/${userId}/edit`)}
              className="bg-background text-contrast hover:text-contrast/50 border-border flex shrink-0 items-center gap-1 rounded-md border p-1 transition-colors"
            >
              <Pencil className="h-3 w-3" />
            </button>
          </div>
          <p className="text-contrast/70 mt-0.5 truncate text-[13px]">{data.nickname}</p>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <VerificationBadge
            verified={data.is_sales_verified}
            label="사업자 인증"
            verifiedColor="emerald"
          />
          <VerificationBadge
            verified={data.is_nice_verified}
            label="NICE 인증"
            verifiedColor="blue"
          />
        </div>
      </div>

      {/* 기본 정보 */}
      <div className="px-5 py-4">
        <p className="text-contrast/90 mb-2.5 text-sm font-medium tracking-widest">기본 정보</p>
        <div className="text-[12px]">
          <InfoRow label="상호명" value={data.b_nm} />
          <InfoRow label="연락처" value={formatPhone(data.phone_num)} />
          <InfoRow label="이메일" value={data.email ?? undefined} />
          <InfoRow label="등급" value={data.tier_display ?? undefined} />
          <InfoRow
            label="환불 계좌"
            value={
              data.refund_account_info?.bank_name || data.refund_account_info?.account_number ? (
                <>
                  {data.refund_account_info.bank_name && (
                    <span className="text-contrast/60 mr-1 font-normal">
                      {data.refund_account_info.bank_name}
                    </span>
                  )}
                  {data.refund_account_info.account_number}
                </>
              ) : undefined
            }
          />
          <InfoRow label="환불 예금주" value={data.refund_account_info?.holder_name} />
          <InfoRow label="추천인" value={data.recommender_display ?? undefined} />
          <InfoRow label="추천인 코드" value={data.referral_code ?? undefined} />
          <InfoRow
            label="가입일시"
            value={<span className="tabular-nums">{formatShortDateTime(data.date_joined)}</span>}
          />
          {data.deleted_at && (
            <InfoRow
              label="삭제일시"
              value={<span className="tabular-nums">{formatShortDateTime(data.deleted_at)}</span>}
            />
          )}
        </div>
      </div>

      {/* 결제 정보 */}
      {data.revenue_info && (
        <div className="border-border border-t px-5 py-4">
          <p className="text-contrast/90 mb-2.5 text-sm font-medium tracking-widest">매출 정보</p>
          <div className="text-[12px]">
            <InfoRow label="누적 매출액" value={formatWon(data.revenue_info.total_paid_amount)} />
            <InfoRow
              label="이번달 매출액"
              value={formatWon(data.revenue_info.this_month_paid_amount)}
            />
            <InfoRow
              label="지난달 매출액"
              value={formatWon(data.revenue_info.last_month_paid_amount)}
            />
          </div>
        </div>
      )}

      {/* NICE 인증 정보 */}
      {data.nice_verification_info && (
        <div className="border-border border-t px-5 py-4">
          <p className="text-contrast/90 mb-2.5 text-sm font-medium tracking-widest">
            NICE 본인인증 정보
          </p>
          <div className="text-[12px]">
            <InfoRow label="인증기관" value={data.nice_verification_info.authority} />
            <InfoRow label="이름" value={data.nice_verification_info.name} />
            <InfoRow
              label="생년월일"
              value={dayjs(data.nice_verification_info.birthdate).format('YYYY년 MM월 DD일')}
            />
            <InfoRow label="성별" value={data.nice_verification_info.gender} />
            <InfoRow label="국적" value={data.nice_verification_info.national_info} />
            <InfoRow
              label="인증 휴대폰"
              value={
                data.nice_verification_info.mobile_co || data.nice_verification_info.mobile_no ? (
                  <>
                    {data.nice_verification_info.mobile_co && (
                      <span className="text-contrast/60 mr-1 font-normal">
                        {data.nice_verification_info.mobile_co}
                      </span>
                    )}
                    {formatPhone(data.nice_verification_info.mobile_no)}
                  </>
                ) : undefined
              }
            />
            <InfoRow
              label="인증일시"
              value={
                <span className="tabular-nums">
                  {formatShortDateTime(data.nice_verification_info.verified_at)}
                </span>
              }
            />
          </div>
        </div>
      )}
    </div>
  );
}
