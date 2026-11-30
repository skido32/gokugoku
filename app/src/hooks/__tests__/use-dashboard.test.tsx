import { renderHook, waitFor } from '@testing-library/react-native';

import { dashboardKeys, useDashboard } from '@/hooks/use-dashboard';
import { sessionKeys } from '@/hooks/use-session';
import { dashboard } from '@/test/fixtures';
import { createWrapper, fetchMock, serve } from '@/test/helpers';

describe('useDashboard', () => {
  it('時計のずれを server_time から求め、304 なら前回の内容を使い続ける', async () => {
    const serverNow = Date.now() + 60_000; // 端末の時計が1分遅れている
    serve({
      'GET /v1/dashboard': [[200, dashboard({ server_time: new Date(serverNow).toISOString() }), { ETag: 'W/"v1"' }], [304]],
    });
    const { queryClient, wrapper } = createWrapper();
    queryClient.setQueryData(sessionKeys.token, 'token');

    const { result } = await renderHook(() => useDashboard(false), { wrapper });
    await waitFor(() => expect(result.current.data).toBeDefined());
    const first = result.current.data!;
    expect(first.offset).toBeGreaterThan(55_000);
    expect(first.etag).toBe('W/"v1"');

    await queryClient.refetchQueries({ queryKey: dashboardKeys.all });

    expect(fetchMock.mock.calls[1][1].headers['If-None-Match']).toBe('W/"v1"');
    expect(result.current.data).toBe(first);
  });
});
