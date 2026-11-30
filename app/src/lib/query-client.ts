import { QueryClient } from '@tanstack/react-query';

import { ApiError } from '@/lib/api';

// 4xx は何度送っても同じ結果になるので、再試行しない。通信の失敗と 5xx は、3回まで再試行する
// テストでは、待ち時間をなくすために retryDelay を 0 にする
export function createQueryClient({ retryDelay }: { retryDelay?: number } = {}) {
  return new QueryClient({
    defaultOptions: {
      queries: {
        ...(retryDelay === undefined ? {} : { retryDelay }),
        retry: (failureCount, error) => !(error instanceof ApiError && error.status < 500) && failureCount < 3,
      },
    },
  });
}
