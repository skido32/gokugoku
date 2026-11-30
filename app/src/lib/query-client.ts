import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';

import { ApiError } from '@/lib/api';

const SESSION_ME = ['session', 'me'] as const; // use-session の sessionKeys.me

// 4xx は何度送っても同じ結果になるので、再試行しない。通信の失敗と 5xx は、3回まで再試行する
// テストでは、待ち時間をなくすために retryDelay を 0 にする
export function createQueryClient({ retryDelay }: { retryDelay?: number } = {}) {
  // どこかで 401(他の端末へ引き継いだ など)になったら、自分の情報を取り直す。
  // そこでも 401 なら、useSession がトークンを捨てて初回ガイドに戻す
  const onError = (error: unknown, queryKey?: readonly unknown[]) => {
    if (!(error instanceof ApiError && error.status === 401)) return;
    if (queryKey && queryKey.join('/') === SESSION_ME.join('/')) return; // 自分の情報の 401 は、useSession が扱う
    client.invalidateQueries({ queryKey: SESSION_ME });
  };
  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({ onError: (error, query) => onError(error, query.queryKey) }),
    mutationCache: new MutationCache({ onError: (error) => onError(error) }),
    defaultOptions: {
      queries: {
        ...(retryDelay === undefined ? {} : { retryDelay }),
        retry: (failureCount, error) => !(error instanceof ApiError && error.status < 500) && failureCount < 3,
      },
    },
  });
  return client;
}
