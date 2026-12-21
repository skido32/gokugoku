import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';

import { signIn } from '@/hooks/use-session';
import { api, isApiError } from '@/lib/api';
import { normalizeCode } from '@/lib/code';
import { errorMessage } from '@/lib/error-message';

export const TRANSFER_CODE_LENGTH = 12;

// 機種変更で引き継ぐ(F-AUTH-3)。前の端末で発行した12文字のコードで、同じ利用者として使い始める。
// 成功すると自分の情報を取り直し、家族に入っていればホームに切り替わる(画面の切り替えはルートのガードが行う)
export const useTransfer = () => {
  const queryClient = useQueryClient();
  const [code, setCode] = useState('');

  const redeem = useMutation({
    mutationFn: (value: string) => api.redeemTransfer(value),
    onSuccess: (account) => signIn(queryClient, account),
  });

  const error = redeem.error
    ? isApiError(redeem.error, 'invalid_code')
      ? 'コードが正しくないか、期限(24時間)が切れています。前のスマホで、もう一度発行してください。'
      : errorMessage(redeem.error)
    : null;

  return {
    code,
    length: TRANSFER_CODE_LENGTH,
    onChangeCode: (text: string) => {
      setCode(normalizeCode(text, TRANSFER_CODE_LENGTH));
      redeem.reset();
    },
    error,
    canSubmit: code.length === TRANSFER_CODE_LENGTH,
    submitting: redeem.isPending,
    onSubmit: () => redeem.mutate(code),
    onBack: () => router.back(),
  };
};
