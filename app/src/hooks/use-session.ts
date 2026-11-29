import { useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { api, isApiError, type Account, type Me } from '@/lib/api';
import { deleteToken, loadToken, saveToken } from '@/lib/auth';

export const sessionKeys = {
  token: ['session', 'token'] as const,
  me: ['session', 'me'] as const,
};

export type SessionStatus =
  | 'loading' // トークンや自分の情報を読み込み中
  | 'signed-out' // まだ利用者がいない(初回起動)
  | 'onboarding' // 利用者はいるが、家族に入っていない
  | 'ready' // 家族に入っている
  | 'error'; // 自分の情報を取れなかった(通信できない など)

export function getToken(queryClient: QueryClient): string | null {
  return queryClient.getQueryData<string | null>(sessionKeys.token) ?? null;
}

// 利用者の作成・引き継ぎで受け取ったトークンを保存し、以後の通信で使う
export async function signIn(queryClient: QueryClient, account: Account, me?: Me) {
  await saveToken(account.token);
  queryClient.setQueryData(sessionKeys.token, account.token);
  if (me) {
    queryClient.setQueryData(sessionKeys.me, me);
  } else {
    await queryClient.invalidateQueries({ queryKey: sessionKeys.me });
  }
}

// トークンを捨てて、初回ガイドに戻る(失効した・アカウントを削除した)
export async function signOut(queryClient: QueryClient) {
  await deleteToken();
  queryClient.clear();
  queryClient.setQueryData(sessionKeys.token, null);
}

export function useSession() {
  const queryClient = useQueryClient();
  const tokenQuery = useQuery({
    queryKey: sessionKeys.token,
    queryFn: async () => (await loadToken()) ?? null,
    staleTime: Infinity,
    gcTime: Infinity,
  });
  const token = tokenQuery.data ?? null;
  const meQuery = useQuery({
    queryKey: sessionKeys.me,
    queryFn: () => api.getMe(token!),
    enabled: token !== null,
  });

  // 他の端末への引き継ぎなどで失効したら、初回ガイドに戻す
  const revoked = isApiError(meQuery.error) && meQuery.error.status === 401;
  useEffect(() => {
    if (revoked) signOut(queryClient);
  }, [revoked, queryClient]);

  const status: SessionStatus = (() => {
    if (tokenQuery.isPending) return 'loading';
    if (token === null || revoked) return 'signed-out';
    if (meQuery.data) return meQuery.data.family ? 'ready' : 'onboarding';
    if (meQuery.isError) return 'error';
    return 'loading';
  })();

  return { status, token, me: meQuery.data ?? null, retry: () => meQuery.refetch() };
}
