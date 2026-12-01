import { useQueryClient } from '@tanstack/react-query';

import { useInvitation } from '@/hooks/use-invitation';
import { finishOnboarding, useSession } from '@/hooks/use-session';

// 初回④ パートナーを招待(ui-brief.md 5.2, F-FAM-3)。
// 開いたときに招待コードを発行し、共有のシートで送る。後で設定から招待してもよい
export const useInvitePartner = () => {
  const queryClient = useQueryClient();
  const { me } = useSession();

  return {
    familyName: me?.family?.name ?? '',
    ...useInvitation('onboarding'),
    onFinish: () => finishOnboarding(queryClient),
  };
};
