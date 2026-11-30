import { act, renderHook, waitFor } from '@testing-library/react-native';

import { enterFamily, finishOnboarding, signIn, useSession } from '@/hooks/use-session';
import { createWrapper, fetchMock, requestOf, respond, secureStore, TOKEN_KEY } from '@/test/helpers';

async function renderSession() {
  const { queryClient, wrapper } = createWrapper();
  const hook = await renderHook(() => useSession(), { wrapper });
  return { ...hook, queryClient };
}

describe('useSession', () => {
  it('トークンがなければ signed-out', async () => {
    const { result } = await renderSession();

    await waitFor(() => expect(result.current.status).toBe('signed-out'));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('家族に入っていなければ onboarding', async () => {
    secureStore.set(TOKEN_KEY, 'saved');
    respond(200, { user: { id: 'u1', name: 'ママ' }, family: null });

    const { result } = await renderSession();

    await waitFor(() => expect(result.current.status).toBe('onboarding'));
    expect(requestOf(0).headers.Authorization).toBe('Bearer saved');
  });

  it('家族に入っていれば ready', async () => {
    secureStore.set(TOKEN_KEY, 'saved');
    respond(200, { user: { id: 'u1', name: 'ママ' }, family: { id: 'f1', name: '山田家', role: 'owner' } });

    const { result } = await renderSession();

    await waitFor(() => expect(result.current.status).toBe('ready'));
  });

  it('家族を作った直後は、招待の画面を閉じるまで onboarding に留める', async () => {
    secureStore.set(TOKEN_KEY, 'saved');
    respond(200, { user: { id: 'u1', name: 'ママ' }, family: null });
    const { result, queryClient } = await renderSession();
    await waitFor(() => expect(result.current.status).toBe('onboarding'));

    await act(() => enterFamily(queryClient, { id: 'f1', name: '山田家' }, 'owner', { inviting: true }));
    await waitFor(() => expect(result.current.me?.family).toEqual({ id: 'f1', name: '山田家', role: 'owner' }));
    expect(result.current.status).toBe('onboarding');

    await act(() => finishOnboarding(queryClient));
    await waitFor(() => expect(result.current.status).toBe('ready'));
  });

  it('招待コードで参加すると、すぐに ready', async () => {
    secureStore.set(TOKEN_KEY, 'saved');
    respond(200, { user: { id: 'u1', name: 'パパ' }, family: null });
    const { result, queryClient } = await renderSession();
    await waitFor(() => expect(result.current.status).toBe('onboarding'));

    await act(() => enterFamily(queryClient, { id: 'f1', name: '山田家' }, 'member'));
    await waitFor(() => expect(result.current.status).toBe('ready'));
  });

  it('トークンが失効していたら(401)、捨てて signed-out に戻す', async () => {
    secureStore.set(TOKEN_KEY, 'revoked');
    respond(401, { error: { code: 'unauthorized', message: 'Unauthorized' } });

    const { result } = await renderSession();

    await waitFor(() => expect(result.current.status).toBe('signed-out'));
    await waitFor(() => expect(secureStore.has(TOKEN_KEY)).toBe(false));
  });

  it('通信できなければ error(トークンは消さない)', async () => {
    secureStore.set(TOKEN_KEY, 'saved');
    fetchMock.mockRejectedValue(new TypeError('Network request failed'));

    const { result } = await renderSession();

    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(secureStore.get(TOKEN_KEY)).toBe('saved');
  });

  it('signIn で保存したトークンを、以後の通信で使う', async () => {
    const { result, queryClient } = await renderSession();
    await waitFor(() => expect(result.current.status).toBe('signed-out'));

    await signIn(queryClient, { token: 'new', user: { id: 'u1', name: null } }, { user: { id: 'u1', name: null }, family: null });

    await waitFor(() => expect(result.current.status).toBe('onboarding'));
    expect(secureStore.get(TOKEN_KEY)).toBe('new');
    expect(result.current.token).toBe('new');
  });
});
