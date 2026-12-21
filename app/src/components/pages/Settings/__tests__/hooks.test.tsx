import { act, renderHook, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';

import { useSettings } from '@/components/pages/Settings/hooks';
import { dashboardKeys } from '@/hooks/use-dashboard';
import { deviceSettingsKeys } from '@/hooks/use-device-settings';
import { familyKeys } from '@/hooks/use-family';
import { sessionKeys } from '@/hooks/use-session';
import type { Me } from '@/lib/api';
import { answerConfirm } from '@/test/confirm';
import { AO, MOMO } from '@/test/fixtures';
import { loadDeviceSettings } from '@/lib/device-settings';
import { createWrapper, fetchMock, secureStore, serve, TOKEN_KEY } from '@/test/helpers';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('expo-web-browser', () => ({ openBrowserAsync: jest.fn(() => Promise.resolve()) }));

const ME: Me = { user: { id: 'u1', name: 'ママ' }, family: { id: 'f1', name: '山田家', role: 'owner' } };
const FAMILY = {
  id: 'f1',
  name: '山田家',
  time_zone: 'Asia/Tokyo',
  members: [
    { id: 'm1', role: 'owner', user: { id: 'u1', name: 'ママ' } },
    { id: 'm2', role: 'member', user: { id: 'u2', name: null } },
  ],
};
const asChild = ({ id, name, color, position, default_feeding_kind }: typeof AO) => ({ id, name, color, position, default_feeding_kind });

async function renderSettings({ me = ME, family = FAMILY, remove = [[204]] as Parameters<typeof serve>[0][string] } = {}) {
  serve({
    'GET /v1/me': [[200, me]],
    'GET /v1/family': [[200, family]],
    // 並び順と違う順で返っても、並び順で出す
    'GET /v1/children': [[200, { children: [asChild(MOMO), asChild(AO)] }]],
    'DELETE /v1/family/memberships/m1': remove,
    'DELETE /v1/family/memberships/m2': remove,
    'DELETE /v1/sessions/others': [[204]],
    'DELETE /v1/me': [[204]],
  });
  const { queryClient, wrapper } = createWrapper();
  queryClient.setQueryData(sessionKeys.token, 'token');
  queryClient.setQueryData(sessionKeys.me, me);
  const hook = await renderHook(() => useSettings(), { wrapper });
  await waitFor(() => expect(hook.result.current.status).toBe('ready'));
  return { ...hook, queryClient };
}

describe('useSettings', () => {
  it('子どもを並び順で、いつもの種類とともに出す', async () => {
    const { result } = await renderSettings();

    expect(result.current.childRows).toEqual([
      { id: 'c-ao', name: 'あお', color: 'blue', kindLabel: 'ミルク' },
      { id: 'c-momo', name: 'もも', color: 'pink', kindLabel: '混合' },
    ]);
    expect(result.current.canAddChild).toBe(true);

    result.current.onOpenChild('c-ao');
    expect(router.push).toHaveBeenCalledWith({ pathname: '/settings/child/[id]', params: { id: 'c-ao' } });
  });

  it('オーナーは、自分以外のメンバーを外せる', async () => {
    const { result } = await renderSettings();

    expect(result.current.members).toEqual([
      { id: 'm1', name: 'ママ', owner: true, me: true, canRemove: false },
      { id: 'm2', name: '名前なし', owner: false, me: false, canRemove: true },
    ]);
  });

  it('メンバーは、他の人を外せない', async () => {
    const { result } = await renderSettings({
      me: { ...ME, user: { id: 'u2', name: null }, family: { ...ME.family!, role: 'member' } },
    });

    expect(result.current.members.map((member) => member.canRemove)).toEqual([false, false]);
  });

  it('確認してから外し、メンバーを取り直す', async () => {
    answerConfirm('confirm');
    const { result } = await renderSettings();
    const before = fetchMock.mock.calls.filter(([url]) => url.endsWith('/v1/family')).length;

    await act(() => result.current.onRemoveMember(result.current.members[1]));

    await waitFor(() =>
      expect(fetchMock.mock.calls.filter(([url]) => url.endsWith('/v1/family')).length).toBeGreaterThan(before),
    );
    expect(fetchMock).toHaveBeenCalledWith(expect.stringMatching(/\/v1\/family\/memberships\/m2$/), expect.objectContaining({ method: 'DELETE' }));
  });

  it('確認でキャンセルしたら、外さない', async () => {
    answerConfirm('cancel');
    const { result } = await renderSettings();

    await act(() => result.current.onRemoveMember(result.current.members[1]));

    expect(fetchMock.mock.calls.some(([, init]) => init.method === 'DELETE')).toBe(false);
  });

  it('抜けると、家族のない状態になり、家族のデータを捨てる', async () => {
    answerConfirm('confirm');
    const { result, queryClient } = await renderSettings();
    // 実際の画面は、初回ガイドに切り替わって閉じる。テストではフックが残り取り直すため、捨てたことを呼び出しで確かめる
    const remove = jest.spyOn(queryClient, 'removeQueries');

    await act(() => result.current.onLeave(result.current.members[0]));

    await waitFor(() => expect(queryClient.getQueryData<Me>(sessionKeys.me)?.family).toBeNull());
    for (const queryKey of [familyKeys.detail, familyKeys.children, dashboardKeys.all]) {
      expect(remove).toHaveBeenCalledWith({ queryKey });
    }
  });

  it('最後の1人が抜けるときは、すべて消えることを伝える', async () => {
    const alert = answerConfirm('cancel');
    const { result } = await renderSettings({ family: { ...FAMILY, members: [FAMILY.members[0]] } });

    await act(() => result.current.onLeave(result.current.members[0]));

    expect(alert).toHaveBeenCalledWith('家族から抜けますか？', expect.stringContaining('すべて消え'), expect.anything(), expect.anything());
  });

  it('外せなければ、理由を出す', async () => {
    answerConfirm('confirm');
    const { result } = await renderSettings({ remove: [new TypeError('Network request failed')] });

    await act(() => result.current.onRemoveMember(result.current.members[1]));

    await waitFor(() => expect(result.current.error).toMatch(/通信できませんでした/));
  });

  it('家族が1人だけなら、端末をなくすと戻せないことを案内する', async () => {
    const alone = await renderSettings({ family: { ...FAMILY, members: [FAMILY.members[0]] } });
    expect(alone.result.current.alone).toBe(true);

    const two = await renderSettings();
    expect(two.result.current.alone).toBe(false);
  });

  it('「押したら量の入力を開く」は、すぐ反映し、端末に保存する', async () => {
    const { result, queryClient } = await renderSettings();
    expect(result.current.autoOpenEditor).toBe(false);

    // 端末からの読み込みが終わる前に変えても、読み込んだ古い値で戻らない
    await act(() => result.current.onChangeAutoOpenEditor(true));

    await waitFor(() => expect(result.current.autoOpenEditor).toBe(true));
    expect(queryClient.getQueryData(deviceSettingsKeys.all)).toEqual({ autoOpenEditor: true, nightScheme: true });
    await waitFor(async () => expect(await loadDeviceSettings()).toEqual({ autoOpenEditor: true, nightScheme: true }));
  });

  it('「夜は暗い配色にする」は、既定でオン。オフにすると端末に保存する', async () => {
    const { result } = await renderSettings();
    await waitFor(() => expect(result.current.nightScheme).toBe(true));

    await act(() => result.current.onChangeNightScheme(false));

    await waitFor(() => expect(result.current.nightScheme).toBe(false));
    await waitFor(async () => expect((await loadDeviceSettings()).nightScheme).toBe(false));
  });

  it('確認してから、ほかの端末をログアウトし、終わったことを伝える', async () => {
    answerConfirm('confirm');
    const { result } = await renderSettings();

    await act(() => result.current.onSignOutOthers());

    await waitFor(() => expect(result.current.notice).toMatch(/ログアウトしました/));
    expect(fetchMock).toHaveBeenCalledWith(expect.stringMatching(/\/v1\/sessions\/others$/), expect.objectContaining({ method: 'DELETE' }));
  });

  it('アカウントを削除すると、トークンを捨てて初回ガイドに戻る', async () => {
    answerConfirm('confirm');
    secureStore.set(TOKEN_KEY, 'token');
    const { result, queryClient } = await renderSettings();

    await act(() => result.current.onDeleteAccount());

    await waitFor(() => expect(queryClient.getQueryData(sessionKeys.token)).toBeNull());
    expect(secureStore.has(TOKEN_KEY)).toBe(false);
  });

  it('最後の1人がアカウントを削除するときは、子どもと記録も消えると伝える', async () => {
    const alert = answerConfirm('cancel');
    const { result } = await renderSettings({ family: { ...FAMILY, members: [FAMILY.members[0]] } });

    await act(() => result.current.onDeleteAccount());

    expect(alert).toHaveBeenCalledWith('アカウントを削除しますか？', expect.stringContaining('子どもと記録もすべて消えます'), expect.anything(), expect.anything());
  });

  it('サポート・プライバシーポリシー・利用規約を、アプリの中のブラウザで開く', async () => {
    const { result } = await renderSettings();

    await act(() => result.current.onOpenSupport());
    await act(() => result.current.onOpenPrivacy());
    await act(() => result.current.onOpenTerms());

    expect(WebBrowser.openBrowserAsync).toHaveBeenNthCalledWith(1, 'https://gokugoku.skido.dev/support');
    expect(WebBrowser.openBrowserAsync).toHaveBeenNthCalledWith(2, 'https://gokugoku.skido.dev/privacy');
    expect(WebBrowser.openBrowserAsync).toHaveBeenNthCalledWith(3, 'https://gokugoku.skido.dev/terms');
  });
});
