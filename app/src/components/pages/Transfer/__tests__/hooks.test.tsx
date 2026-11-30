import { act, renderHook, waitFor } from '@testing-library/react-native';

import { useTransfer } from '@/components/pages/Transfer/hooks';
import { createWrapper, requestOf, respond, secureStore, TOKEN_KEY } from '@/test/helpers';

jest.mock('expo-router', () => ({ router: { back: jest.fn() } }));

describe('useTransfer', () => {
  it('入力を正規化し、12文字そろうまで送れない', async () => {
    const { wrapper } = createWrapper();
    const { result } = await renderHook(() => useTransfer(), { wrapper });

    await act(() => result.current.onChangeCode('abcd-efgh-jkl'));
    expect(result.current.code).toBe('ABCDEFGHJKL');
    expect(result.current.canSubmit).toBe(false);

    await act(() => result.current.onChangeCode('abcd-efgh-jklm'));
    expect(result.current.canSubmit).toBe(true);
  });

  it('引き継ぐと、新しいトークンを保存する', async () => {
    respond(201, { token: 'moved', user: { id: 'u1', name: 'ママ' } });
    respond(200, { user: { id: 'u1', name: 'ママ' }, family: { id: 'f1', name: '山田家', role: 'owner' } });
    const { wrapper } = createWrapper();
    const { result } = await renderHook(() => useTransfer(), { wrapper });

    await act(() => result.current.onChangeCode('ABCDEFGHJKLM'));
    await act(() => result.current.onSubmit());

    await waitFor(() => expect(secureStore.get(TOKEN_KEY)).toBe('moved'));
    expect(requestOf(0)).toMatchObject({ method: 'POST', body: { code: 'ABCDEFGHJKLM' } });
  });

  it('誤り・期限切れのコードは、発行し直すよう知らせる。入力を直すと消える', async () => {
    respond(422, { error: { code: 'invalid_code', message: 'Unprocessable Content' } });
    const { wrapper } = createWrapper();
    const { result } = await renderHook(() => useTransfer(), { wrapper });

    await act(() => result.current.onChangeCode('ABCDEFGHJKLM'));
    await act(() => result.current.onSubmit());

    await waitFor(() => expect(result.current.error).toMatch(/期限\(24時間\)が切れています/));
    await act(() => result.current.onChangeCode('ABCDEFGHJKL'));
    expect(result.current.error).toBeNull();
  });
});
