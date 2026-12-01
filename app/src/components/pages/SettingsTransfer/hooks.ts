import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';

import { requireToken } from '@/hooks/use-session';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/error-message';
import { formatCode } from '@/lib/invitation';
import { dateTimeLabel } from '@/lib/time';

export const transferCodeKeys = { current: ['account', 'transfer-code'] as const };

// 設定 → 機種変更の引き継ぎ(F-AUTH-3, UC-8)。
// 開くたびに新しいコードを出し、閉じたら捨てる(画面に出したままにしない)
export const useSettingsTransfer = () => {
  const queryClient = useQueryClient();
  const transferCode = useQuery({
    queryKey: transferCodeKeys.current,
    queryFn: () => api.issueTransferCode(requireToken(queryClient)),
    staleTime: Infinity,
    gcTime: 0,
  });

  return {
    code: transferCode.data ? formatCode(transferCode.data.code) : null,
    expiry: transferCode.data ? dateTimeLabel(transferCode.data.expires_at) : null,
    loading: transferCode.isPending,
    error: transferCode.error ? errorMessage(transferCode.error) : null,
    onRetry: () => transferCode.refetch(),
    onBack: () => router.back(),
  };
};
