import { useQuery, useQueryClient } from '@tanstack/react-query';

import { requireToken } from '@/hooks/use-session';
import { api, type Dashboard } from '@/lib/api';
import { clockOffset } from '@/lib/time';

export const dashboardKeys = { all: ['dashboard'] as const };

export const POLL_INTERVAL = 5_000; // F-VIEW-5(パートナーの記録を5秒ほどで出す)

export type DashboardData = {
  dashboard: Dashboard;
  etag: string | null;
  offset: number; // 端末の時計に足すと、サーバーの時刻になる差
};

// ホームの内容(design.md 3.3, 4.4)。polling の間だけ5秒ごとに取り直す。
// 変化がなければ 304 が返るので、前回の内容(と時計のずれ)を使い続ける
export function useDashboard(polling: boolean) {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: dashboardKeys.all,
    queryFn: async (): Promise<DashboardData> => {
      const previous = queryClient.getQueryData<DashboardData>(dashboardKeys.all);
      const result = await api.getDashboard(requireToken(queryClient), previous?.etag ?? null);
      if (result === null && previous) return previous;
      if (result === null) throw new Error('304 without a cached dashboard');
      return { dashboard: result.data, etag: result.etag, offset: clockOffset(result.data.server_time, Date.now()) };
    },
    refetchInterval: polling ? POLL_INTERVAL : false,
    refetchIntervalInBackground: false,
  });
}
