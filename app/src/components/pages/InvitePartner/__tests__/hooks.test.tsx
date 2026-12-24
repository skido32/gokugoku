import { act, renderHook, waitFor } from '@testing-library/react-native';
import { Share } from 'react-native';

import { useInvitePartner } from '@/components/pages/InvitePartner/hooks';
import { sessionKeys } from '@/hooks/use-session';
import { createWrapper, fetchMock, requestWith, serve } from '@/test/helpers';

const ME = { user: { id: 'u1', name: 'ママ' }, family: { id: 'f1', name: '山田家' } };
const INVITATION = { code: 'ABCDEFGH', expires_at: '2026-12-07T00:00:00Z' };

async function renderInvitePartner(issue: Parameters<typeof serve>[0][string] = [[201, INVITATION]]) {
  serve({ 'GET /v1/me': [[200, ME]], 'POST /v1/family/invitations': issue });
  const { queryClient, wrapper } = createWrapper();
  queryClient.setQueryData(sessionKeys.token, 'token');
  queryClient.setQueryData(sessionKeys.me, ME);
  queryClient.setQueryData(sessionKeys.inviting, true);
  const hook = await renderHook(() => useInvitePartner(), { wrapper });
  return { ...hook, queryClient };
}

describe('useInvitePartner', () => {
  it('開くと招待コードを発行し、区切って見せる', async () => {
    const { result } = await renderInvitePartner([[201, { ...INVITATION, expires_at: new Date(2026, 11, 7, 12).toISOString() }]]);

    await waitFor(() => expect(result.current.code).toBe('ABCD-EFGH'));
    expect(result.current.expiry).toBe('12月7日');
    expect(result.current.familyName).toBe('山田家');
    expect(requestWith('POST')).toMatchObject({ headers: { Authorization: 'Bearer token' } });
    // 発行し直すと古いコードが使えなくなるため、1回だけ発行する
    expect(fetchMock.mock.calls.filter(([url]) => url.endsWith('/v1/family/invitations'))).toHaveLength(1);
  });

  it('共有のシートで、招待リンクとコードを送る', async () => {
    const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction', activityType: undefined });
    const { result } = await renderInvitePartner();
    await waitFor(() => expect(result.current.code).not.toBeNull());

    await act(() => result.current.onShare());

    // テストは iOS として動く。リンクは url で渡す
    const { message, url } = share.mock.calls[0][0] as { message: string; url?: string };
    expect(url).toBe('https://gokugoku.skido.dev/invite/ABCDEFGH');
    expect(message).toContain('ABCD-EFGH');
  });

  it('発行できなければ、もう一度試せる', async () => {
    const offline = new TypeError('Network request failed');
    const { result } = await renderInvitePartner([offline, offline, offline, offline, [201, INVITATION]]);

    await waitFor(() => expect(result.current.error).toMatch(/通信できませんでした/), { timeout: 3000 });
    await act(() => result.current.onRetry());
    await waitFor(() => expect(result.current.code).toBe('ABCD-EFGH'));
  });

  it('「はじめる」で、ホームに切り替える', async () => {
    const { result, queryClient } = await renderInvitePartner();

    await act(() => result.current.onFinish());

    await waitFor(() => expect(queryClient.getQueryData(sessionKeys.inviting)).toBe(false));
  });
});
