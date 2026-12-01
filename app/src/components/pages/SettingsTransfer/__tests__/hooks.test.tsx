import { renderHook, waitFor } from '@testing-library/react-native';

import { useSettingsTransfer } from '@/components/pages/SettingsTransfer/hooks';
import { sessionKeys } from '@/hooks/use-session';
import { createWrapper, requestWith, serve } from '@/test/helpers';

jest.mock('expo-router', () => ({ router: { back: jest.fn() } }));

describe('useSettingsTransfer', () => {
  it('開くと引き継ぎコードを発行し、区切って、期限の日時とともに出す', async () => {
    const expiresAt = new Date(2026, 11, 2, 9, 5).toISOString();
    serve({ 'POST /v1/transfer_codes': [[201, { code: 'ABCDEFGHJKLM', expires_at: expiresAt }]] });
    const { queryClient, wrapper } = createWrapper();
    queryClient.setQueryData(sessionKeys.token, 'token');

    const { result } = await renderHook(() => useSettingsTransfer(), { wrapper });

    await waitFor(() => expect(result.current.code).toBe('ABCD-EFGH-JKLM'));
    expect(result.current.expiry).toBe('12月2日 9:05');
    expect(requestWith('POST')).toMatchObject({ headers: { Authorization: 'Bearer token' } });
  });

  it('回数制限なら、時間をおくよう伝える', async () => {
    serve({ 'POST /v1/transfer_codes': [[429, { error: { code: 'rate_limited' } }]] });
    const { queryClient, wrapper } = createWrapper();
    queryClient.setQueryData(sessionKeys.token, 'token');

    const { result } = await renderHook(() => useSettingsTransfer(), { wrapper });

    await waitFor(() => expect(result.current.error).toMatch(/時間をおいて/));
  });
});
