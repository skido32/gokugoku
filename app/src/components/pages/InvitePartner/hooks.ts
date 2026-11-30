import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Share } from 'react-native';

import { finishOnboarding, requireToken, useSession } from '@/hooks/use-session';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/error-message';
import { formatCode, formatExpiry, invitationLink, invitationMessage } from '@/lib/invitation';

export const invitationKeys = { current: ['family', 'invitation'] as const };

// 初回④ パートナーを招待(ui-brief.md 5.2, F-FAM-3)。
// 開いたときに招待コードを発行し、共有のシートで送る。後で設定から招待してもよい
export const useInvitePartner = () => {
  const queryClient = useQueryClient();
  const { me } = useSession();

  // 発行し直すと古いコードは使えなくなるため、この画面にいる間は1つのコードを使い続ける
  const invitation = useQuery({
    queryKey: invitationKeys.current,
    queryFn: () => api.issueInvitation(requireToken(queryClient)),
    staleTime: Infinity,
  });

  const code = invitation.data?.code ?? null;

  return {
    familyName: me?.family?.name ?? '',
    code: code && formatCode(code),
    expiry: invitation.data ? formatExpiry(invitation.data.expires_at) : null,
    loading: invitation.isPending,
    error: invitation.error ? errorMessage(invitation.error) : null,
    onRetry: () => invitation.refetch(),
    onShare: async () => {
      if (code === null) return;
      // 共有のシートを閉じただけのときも、何もしない(送ったかどうかは、確かめようがない)
      await Share.share({ message: invitationMessage(code, invitationLink(code)) }).catch(() => undefined);
    },
    onFinish: () => finishOnboarding(queryClient),
  };
};
