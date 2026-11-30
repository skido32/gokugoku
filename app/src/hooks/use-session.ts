import { useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { api, isApiError, type Account, type Family, type Me, type Role } from '@/lib/api';
import { deleteToken, loadToken, saveToken } from '@/lib/auth';

export const sessionKeys = {
  token: ['session', 'token'] as const,
  me: ['session', 'me'] as const,
  // 家族を作った直後の「パートナーを招待」の画面にいる間は、まだホームに切り替えない
  inviting: ['session', 'inviting'] as const,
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

// 初回ガイドの途中など、利用者がいるはずの場面で使う
export function requireToken(queryClient: QueryClient): string {
  const token = getToken(queryClient);
  if (token === null) throw new Error('session token is missing');
  return token;
}

// 家族を作る・参加するの応答が届かずに送り直すと、409 already_in_family になる。
// そのときは「入れていた」とみなし、いま入っている家族を返す
export async function recoverJoinedFamily(token: string, error: unknown): Promise<NonNullable<Me['family']>> {
  if (!isApiError(error, 'already_in_family')) throw error;
  const me = await api.getMe(token);
  if (!me.family) throw error;
  return me.family;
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

// 家族を作った・参加した。自分の情報を更新すると、ルートのガードがホームに切り替える。
// inviting なら、招待の画面を閉じる(finishOnboarding)まで、初回ガイドに留める
export function enterFamily(queryClient: QueryClient, family: Pick<Family, 'id' | 'name'>, role: Role, { inviting = false } = {}) {
  queryClient.setQueryData(sessionKeys.inviting, inviting);
  queryClient.setQueryData<Me>(sessionKeys.me, (me) => me && { ...me, family: { id: family.id, name: family.name, role } });
}

export function finishOnboarding(queryClient: QueryClient) {
  queryClient.setQueryData(sessionKeys.inviting, false);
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
  // サーバーには問い合わせない、画面の状態(enterFamily で変わる)
  const invitingQuery = useQuery({
    queryKey: sessionKeys.inviting,
    queryFn: () => false,
    initialData: false,
    staleTime: Infinity,
    gcTime: Infinity,
  });

  // 他の端末への引き継ぎなどで失効したら、初回ガイドに戻す
  const revoked = isApiError(meQuery.error) && meQuery.error.status === 401;
  useEffect(() => {
    if (revoked) signOut(queryClient);
  }, [revoked, queryClient]);

  const status: SessionStatus = (() => {
    if (tokenQuery.isPending) return 'loading';
    if (token === null || revoked) return 'signed-out';
    if (meQuery.data) return meQuery.data.family && !invitingQuery.data ? 'ready' : 'onboarding';
    if (meQuery.isError) return 'error';
    return 'loading';
  })();

  return { status, token, me: meQuery.data ?? null, retry: () => meQuery.refetch() };
}
