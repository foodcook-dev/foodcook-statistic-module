import { useRef } from 'react';
import dayjs from 'dayjs';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import {
  UserInfoSection,
  UserInfoSectionRef,
} from '@/components/modules/user-management/form/UserInfoSection';
import {
  getUserDetail,
  postReferralCodeValidate,
  patchUserUpdate,
} from '@/libs/user-management-api';
import { useAlert } from '@/hooks/useAlert';
import { showToastMessage } from '@/libs/toast-message';
import { toUserEditFields } from '@/constants/user-management/form-data-field';

export default function UserEdit() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const setAlert = useAlert();
  const userInfoRef = useRef<UserInfoSectionRef>(null);

  const { data: userInfo, isLoading } = useQuery({
    queryKey: ['userDetail', id],
    queryFn: () => getUserDetail(Number(id)),
    enabled: !!id,
  });

  const { mutateAsync: validateReferralCode } = useMutation({
    mutationFn: (code: string) => postReferralCodeValidate(code),
    onSuccess: (data) => {
      if (data.detail === '유효하지 않은 추천인 코드입니다.') {
        throw new Error(data.detail);
      }
    },
    onError: (error: any) => {
      setAlert({
        message:
          error.message || error.detail || '추천인 코드 검증에 실패했습니다. 다시 시도해주세요.',
      });
      return;
    },
  });

  const { mutate: updateUser, isPending } = useMutation({
    mutationFn: (data: object) => patchUserUpdate(Number(id), data),
    onSuccess: () => {
      showToastMessage({ content: '사용자 정보가 수정되었습니다.' });
      navigate(-1);
    },
    onError: (error: any) => {
      setAlert({ message: error.detail || '수정에 실패했습니다. 다시 시도해주세요.' });
    },
  });

  const handleSubmit = async () => {
    if (!userInfoRef.current?.validate())
      return setAlert({ message: '미입력 또는 잘못입력된 정보가 있습니다.' });

    const userForm = userInfoRef.current!.getFormData();

    if (userForm.referral_code) await validateReferralCode(userForm.referral_code);

    updateUser(toUserEditFields(userForm).fields);
  };

  if (isLoading || !userInfo) return null;

  return (
    <div className="flex h-full w-full flex-col items-center gap-4 p-8">
      <div className="flex w-full max-w-[1200px] flex-col gap-4">
        <UserInfoSection
          ref={userInfoRef}
          initialData={{
            username: userInfo.username,
            nickname: userInfo.nickname,
            phone_num: userInfo.phone_num ?? '',
            email: userInfo.email ?? '',
            tier: userInfo.tier ?? 0,
            recommender: userInfo.recommender,
            referral_code: userInfo.referral_code ?? '',
            memo: userInfo.memo ?? '',
            deleted_at: userInfo.deleted_at
              ? dayjs(userInfo.deleted_at).format('YYYY-MM-DDTHH:mm')
              : '',
            bank_code: userInfo.refund_account_info?.bank_code ?? '',
            account_number: userInfo.refund_account_info?.account_number ?? '',
            account_holder: userInfo.refund_account_info?.holder_name ?? '',
          }}
          mode="edit"
        />

        <div className="flex justify-end pb-8">
          <Button onClick={handleSubmit} disabled={isPending}>
            수정
          </Button>
        </div>
      </div>
    </div>
  );
}
