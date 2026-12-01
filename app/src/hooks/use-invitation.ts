import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Share } from 'react-native';

import { requireToken } from '@/hooks/use-session';
import { api, isApiError } from '@/lib/api';
import { errorMessage } from '@/lib/error-message';
import { formatCode, formatExpiry, invitationLink, invitationMessage } from '@/lib/invitation';

export const invitationKeys = {
  onboarding: ['family', 'invitation', 'onboarding'] as const,
  settings: ['family', 'invitation', 'settings'] as const,
};

// 招待コードを発行し、共有のシートで送る(F-FAM-3)。
// 発行し直すと古いコードは使えなくなるため、画面を開いている間は1つのコードを使い続ける。
// 設定から開いたときは、閉じたら捨てる(前に送ったコードは使われたかもしれないため、開くたびに出し直す)
export function useInvitation(screen: keyof typeof invitationKeys) {
  const queryClient = useQueryClient();
  const invitation = useQuery({
    queryKey: invitationKeys[screen],
    queryFn: () => api.issueInvitation(requireToken(queryClient)),
    staleTime: Infinity,
    gcTime: screen === 'settings' ? 0 : undefined,
  });
  const code = invitation.data?.code ?? null;

  return {
    code: code && formatCode(code),
    expiry: invitation.data ? formatExpiry(invitation.data.expires_at) : null,
    loading: invitation.isPending,
    error: invitation.error ? invitationError(invitation.error) : null,
    onRetry: () => invitation.refetch(),
    onShare: async () => {
      if (code === null) return;
      // 共有のシートを閉じただけのときも、何もしない(送ったかどうかは、確かめようがない)
      await Share.share({ message: invitationMessage(code, invitationLink(code)) }).catch(() => undefined);
    },
  };
}

function invitationError(error: unknown): string {
  if (isApiError(error, 'family_full')) return '家族は6人までです。招待するには、誰かに抜けてもらってください。';
  return errorMessage(error);
}
