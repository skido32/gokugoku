import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';

import { usePendingInvite } from '@/hooks/use-invite-link';
import { getToken, sessionKeys, signIn, useSession } from '@/hooks/use-session';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/error-message';
import { pendingInvite } from '@/lib/invite-link';
import { normalizeName, validateName, type NameError } from '@/lib/name';
import { openSitePage } from '@/lib/site';

const NAME_ERRORS: Record<NameError, string> = {
  blank: '呼び名を入れてください',
  too_long: '20文字までにしてください',
};

// 初回① 呼び名(ui-brief.md 5.2)。
// まだ利用者がいなければ、ここで匿名の利用者を作る(登録やログインはない。F-AUTH-1)
export const useWelcome = () => {
  const queryClient = useQueryClient();
  const { me } = useSession();
  const [name, setName] = useState(me?.user.name ?? '');
  const validation = validateName(name);
  // 招待リンクから来た(design.md 5.3)
  const invited = usePendingInvite() !== null;

  const submit = useMutation({
    mutationFn: async (value: string) => {
      let token = getToken(queryClient);
      if (token === null) {
        const account = await api.createAccount();
        await signIn(queryClient, account, { user: account.user, family: null });
        token = account.token;
      }
      return api.updateMe(token, value);
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(sessionKeys.me, updated);
      // 招待リンクから来たときは、「はじめかた」を飛ばす(参加の確認へは useInviteLink が進める)
      if (pendingInvite.get() === null) router.push('/start');
    },
  });

  return {
    name,
    setName,
    invited,
    // 長すぎるときは、入力中から知らせる。空のときは、ボタンを押せなくするだけにする
    error: validation === 'too_long' ? NAME_ERRORS.too_long : submit.error ? errorMessage(submit.error) : null,
    canSubmit: validation === null,
    submitting: submit.isPending,
    onSubmit: () => {
      if (validation === null) submit.mutate(normalizeName(name));
    },
    // はじめる前に、規約とポリシーを開けるようにする(ui-brief.md 5.2)
    onOpenTerms: () => openSitePage('terms'),
    onOpenPrivacy: () => openSitePage('privacy'),
    // 引き継ぐと前の端末の呼び名が戻るため、呼び名を入れずに進める(使わない利用者を作らない)
    // 招待リンクから来た人には出さない(招待とは別の用事のため)
    onTransfer: invited ? null : () => router.push('/transfer'),
  };
};

// 呼び名を入れた後にアプリを閉じた人は、続きの画面から始める(呼び名を直すために戻ってきた場合を除く)
export const useResumeOnboarding = (editing: boolean) => {
  const { me } = useSession();
  const [resume] = useState(() => !editing && Boolean(me?.user.name));
  return resume;
};
