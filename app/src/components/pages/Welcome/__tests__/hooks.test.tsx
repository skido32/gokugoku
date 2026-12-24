import { act, renderHook, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import { useWelcome } from '@/components/pages/Welcome/hooks';
import { sessionKeys } from '@/hooks/use-session';
import { pendingInvite } from '@/lib/invite-link';
import { createWrapper, fetchMock, requestOf, requestWith, respond, secureStore, TOKEN_KEY } from '@/test/helpers';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const user = { id: 'u1', name: null };

describe('useWelcome', () => {
  it('初回は、匿名の利用者を作ってから呼び名を保存し、次の画面へ進む', async () => {
    respond(201, { token: 'new-token', user });
    respond(200, { user: { ...user, name: 'ママ' }, family: null });
    const { wrapper } = createWrapper();
    const { result } = await renderHook(() => useWelcome(), { wrapper });

    await act(() => result.current.setName('  ママ '));
    await act(() => result.current.onSubmit());

    await waitFor(() => expect(router.push).toHaveBeenCalledWith('/start'));
    expect(requestOf(0)).toMatchObject({ method: 'POST', url: expect.stringMatching(/\/v1\/accounts$/) });
    expect(requestOf(1)).toMatchObject({ method: 'PATCH', body: { user: { name: 'ママ' } } });
    expect(requestOf(1).headers.Authorization).toBe('Bearer new-token');
    expect(secureStore.get(TOKEN_KEY)).toBe('new-token');
  });

  it('呼び名を直しに戻ったときは、利用者を作り直さない', async () => {
    // アプリでは、自分の情報を読み込んでから画面を出す(src/app/_layout.tsx)
    const { wrapper, queryClient } = createWrapper();
    queryClient.setQueryData(sessionKeys.token, 'saved');
    queryClient.setQueryData(sessionKeys.me, { user: { ...user, name: 'ママ' }, family: null });
    const { result } = await renderHook(() => useWelcome(), { wrapper });
    expect(result.current.name).toBe('ママ'); // 保存済みの呼び名が入る

    fetchMock.mockImplementation(async (_url: string, init: RequestInit) =>
      new Response(JSON.stringify({ user: { ...user, name: init.method === 'PATCH' ? 'パパ' : 'ママ' }, family: null }), { status: 200 }),
    );
    await act(() => result.current.setName('パパ'));
    await act(() => result.current.onSubmit());

    await waitFor(() => expect(router.push).toHaveBeenCalled());
    expect(requestWith('PATCH')).toMatchObject({ body: { user: { name: 'パパ' } } });
    expect(requestWith('PATCH').headers.Authorization).toBe('Bearer saved');
    expect(() => requestWith('POST')).toThrow(); // 利用者を作り直していない
  });

  it('21文字以上は、送らずに知らせる', async () => {
    const { wrapper } = createWrapper();
    const { result } = await renderHook(() => useWelcome(), { wrapper });

    await act(() => result.current.setName('あ'.repeat(21)));

    expect(result.current.canSubmit).toBe(false);
    expect(result.current.error).toBe('20文字までにしてください');
  });

  it('通信できなければ、もう一度試すよう知らせる', async () => {
    const { wrapper } = createWrapper();
    const { result } = await renderHook(() => useWelcome(), { wrapper });
    globalThis.fetch = jest.fn().mockRejectedValue(new TypeError('Network request failed'));

    await act(() => result.current.setName('ママ'));
    await act(() => result.current.onSubmit());

    await waitFor(() => expect(result.current.error).toMatch(/通信できませんでした/));
  });

  it('機種変更の人は、利用者を作らずに引き継ぎの画面へ進む', async () => {
    const { wrapper } = createWrapper();
    const { result } = await renderHook(() => useWelcome(), { wrapper });

    await act(() => result.current.onTransfer?.());

    expect(router.push).toHaveBeenCalledWith('/transfer');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  describe('招待リンクから来たとき', () => {
    beforeEach(() => pendingInvite.set('ABCDEFGH'));
    afterEach(() => {
      pendingInvite.take();
    });

    it('招待を受け取ったことを出し、機種変更の引き継ぎは出さない', async () => {
      const { wrapper } = createWrapper();
      const { result } = await renderHook(() => useWelcome(), { wrapper });

      expect(result.current.invited).toBe(true);
      expect(result.current.onTransfer).toBeNull();
    });

    it('呼び名を入れても「はじめかた」へは進まない(参加の確認へは、リンクの受け取りが進める)', async () => {
      respond(201, { token: 'new-token', user });
      respond(200, { user: { ...user, name: 'ママ' }, family: null });
      const { wrapper, queryClient } = createWrapper();
      const { result } = await renderHook(() => useWelcome(), { wrapper });

      await act(() => result.current.setName('ママ'));
      await act(() => result.current.onSubmit());

      await waitFor(() => expect(queryClient.getQueryData(sessionKeys.me)).toMatchObject({ user: { name: 'ママ' } }));
      expect(router.push).not.toHaveBeenCalled();
      expect(pendingInvite.get()).toBe('ABCDEFGH'); // 使うのは、リンクの受け取り
    });
  });
});
