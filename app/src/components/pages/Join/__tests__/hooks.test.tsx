import { act, renderHook, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import { useJoin } from '@/components/pages/Join/hooks';
import { sessionKeys } from '@/hooks/use-session';
import { createWrapper, fetchMock, requestOf, respond } from '@/test/helpers';

jest.mock('expo-router', () => ({ router: { back: jest.fn() } }));

const PREVIEW = { family: { name: '山田家', members_count: 1 }, invited_by: { name: 'ママ' } };
const FAMILY = { id: 'f1', name: '山田家', time_zone: 'Asia/Tokyo', members: [] };

async function renderJoin(initialCode?: string) {
  const { queryClient, wrapper } = createWrapper();
  queryClient.setQueryData(sessionKeys.token, 'token');
  queryClient.setQueryData(sessionKeys.me, { user: { id: 'u2', name: 'パパ' }, family: null });
  const hook = await renderHook(() => useJoin(initialCode), { wrapper });
  return { ...hook, queryClient };
}

async function previewWith(result: Awaited<ReturnType<typeof renderJoin>>['result']) {
  respond(200, PREVIEW);
  await act(() => result.current.onChangeCode('abcd-efgh'));
  await act(() => result.current.onPreview());
  await waitFor(() => expect(result.current.invitation).not.toBeNull());
}

describe('useJoin', () => {
  it('リンクから開いたら、コードが入った状態で始め、ボタンを押さずに確かめる', async () => {
    respond(200, PREVIEW);
    const { result } = await renderJoin('abcd-efgh');

    expect(result.current.code).toBe('ABCDEFGH');
    await waitFor(() => expect(result.current.invitation).toEqual({ familyName: '山田家', invitedBy: 'ママ', membersCount: 1 }));
    expect(requestOf(0)).toMatchObject({ method: 'POST', body: { code: 'ABCDEFGH' } });
  });

  it('リンクのコードが使えなければ、コードを入れたまま理由を出す', async () => {
    respond(422, { error: { code: 'invalid_code', message: 'Unprocessable Content' } });
    const { result } = await renderJoin('ABCDEFGH');

    await waitFor(() => expect(result.current.error).toMatch(/もう一度発行してもらってください/));
    expect(result.current.invitation).toBeNull();
    expect(result.current.code).toBe('ABCDEFGH');
  });

  it('自分で入れるときは、ボタンを押すまで確かめない', async () => {
    const { result } = await renderJoin();

    await act(() => result.current.onChangeCode('abcd-efgh'));

    expect(result.current.canPreview).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('参加する前に、家族名と招待した人を見せる。コードは本文で送る', async () => {
    const { result } = await renderJoin();

    await previewWith(result);

    expect(result.current.invitation).toEqual({ familyName: '山田家', invitedBy: 'ママ', membersCount: 1 });
    expect(requestOf(0)).toMatchObject({ method: 'POST', body: { code: 'ABCDEFGH' } });
    expect(requestOf(0).url).not.toContain('ABCDEFGH');
  });

  it('参加すると、メンバーとして家族に入り、ホームに切り替わる', async () => {
    const { result, queryClient } = await renderJoin();
    await previewWith(result);

    respond(201, FAMILY);
    await act(() => result.current.onJoin());

    await waitFor(() =>
      expect(queryClient.getQueryData(sessionKeys.me)).toMatchObject({ family: { id: 'f1', name: '山田家' } }),
    );
    expect(requestOf(1)).toMatchObject({ method: 'POST', body: { code: 'ABCDEFGH' } });
    expect(requestOf(1).url).toMatch(/\/v1\/invitations\/accept$/);
  });

  it('誤り・期限切れのコードは、発行し直してもらうよう知らせる', async () => {
    const { result } = await renderJoin();
    await act(() => result.current.onChangeCode('ABCDEFGH'));

    respond(422, { error: { code: 'invalid_code', message: 'Unprocessable Content' } });
    await act(() => result.current.onPreview());

    await waitFor(() => expect(result.current.error).toMatch(/もう一度発行してもらってください/));
    expect(result.current.invitation).toBeNull();
  });

  it('満員なら、参加できないことを知らせる', async () => {
    const { result } = await renderJoin();
    await previewWith(result);

    respond(422, { error: { code: 'family_full', message: 'Unprocessable Content' } });
    await act(() => result.current.onJoin());

    await waitFor(() => expect(result.current.error).toMatch(/6人が参加しています。招待した方に伝えて/));
  });

  it('確認の画面で戻ると、コードの入力に戻る', async () => {
    const { result } = await renderJoin();
    await previewWith(result);

    await act(() => result.current.onBack());

    await waitFor(() => expect(result.current.invitation).toBeNull());
    expect(result.current.code).toBe('ABCDEFGH');
    expect(router.back).not.toHaveBeenCalled();
  });
});
