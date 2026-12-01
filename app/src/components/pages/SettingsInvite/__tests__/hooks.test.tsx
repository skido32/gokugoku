import { renderHook, waitFor } from '@testing-library/react-native';

import { useSettingsInvite } from '@/components/pages/SettingsInvite/hooks';
import { sessionKeys } from '@/hooks/use-session';
import { createWrapper, fetchMock, serve } from '@/test/helpers';

jest.mock('expo-router', () => ({ router: { back: jest.fn() } }));

const issues = () => fetchMock.mock.calls.filter(([url]) => url.endsWith('/v1/family/invitations')).length;

describe('useSettingsInvite', () => {
  it('開くたびに、新しいコードを出す', async () => {
    serve({ 'POST /v1/family/invitations': [[201, { code: 'ABCDEFGH', expires_at: '2026-12-08T00:00:00Z' }]] });
    const { queryClient, wrapper } = createWrapper();
    queryClient.setQueryData(sessionKeys.token, 'token');

    const first = await renderHook(() => useSettingsInvite(), { wrapper });
    await waitFor(() => expect(first.result.current.code).toBe('ABCD-EFGH'));
    await first.unmount();
    // 閉じたら捨てる(gcTime 0)。捨てる処理は次のタイマーで動く
    await waitFor(() => expect(queryClient.getQueryCache().getAll()).toHaveLength(1));

    const second = await renderHook(() => useSettingsInvite(), { wrapper });
    await waitFor(() => expect(second.result.current.code).toBe('ABCD-EFGH'));
    expect(issues()).toBe(2);
  });

  it('家族が満員なら、そう伝える', async () => {
    serve({ 'POST /v1/family/invitations': [[422, { error: { code: 'family_full' } }]] });
    const { queryClient, wrapper } = createWrapper();
    queryClient.setQueryData(sessionKeys.token, 'token');

    const { result } = await renderHook(() => useSettingsInvite(), { wrapper });

    await waitFor(() => expect(result.current.error).toMatch(/6人まで/));
  });
});
