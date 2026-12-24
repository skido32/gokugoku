import { act, renderHook, waitFor } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import { AppState } from 'react-native';

import { IDLE_TIMEOUT_MS, sharingLabel, useHome } from '@/components/pages/Home/hooks';
import { dashboardKeys } from '@/hooks/use-dashboard';
import { sessionKeys } from '@/hooks/use-session';
import { DEFAULT_DEVICE_SETTINGS, saveDeviceSettings } from '@/lib/device-settings';
import { AO, MOMO, child, dashboard, feeding, feedingResult } from '@/test/fixtures';
import { createWrapper, fetchMock, serve } from '@/test/helpers';

jest.mock('expo-router', () => ({ useIsFocused: () => true }));

// 送り直しの待ち時間をなくす
jest.mock('@/lib/retry', () => {
  const actual = jest.requireActual('@/lib/retry');
  return { ...actual, withRetry: (fn: () => Promise<unknown>) => actual.withRetry(fn, [0, 0, 0]) };
});

const ME = { user: { id: 'u1', name: 'ママ' }, family: { id: 'f1', name: '山田家' } };
const member = (id: string, name: string | null) => ({ id, user: { id, name }, last_used_at: null });
const FAMILY = { id: 'f1', name: '山田家', time_zone: 'Asia/Tokyo', members: [member('u1', 'ママ'), member('u2', 'パパ')] };

async function renderHome(board = dashboard(), routes: Parameters<typeof serve>[0] = {}) {
  serve({ 'GET /v1/me': [[200, ME]], 'GET /v1/dashboard': [[200, board]], 'GET /v1/family': [[200, FAMILY]], ...routes });
  const { queryClient, wrapper } = createWrapper();
  queryClient.setQueryData(sessionKeys.token, 'token');
  queryClient.setQueryData(sessionKeys.me, ME);
  const hook = await renderHook(() => useHome(), { wrapper });
  await waitFor(() => expect(hook.result.current.status).toBe('ready'));
  return { ...hook, queryClient };
}

const dashboardRequests = () => fetchMock.mock.calls.filter(([url]) => String(url).endsWith('/v1/dashboard')).length;

type Ready = Extract<ReturnType<typeof useHome>, { status: 'ready' }>;
const ready = (value: ReturnType<typeof useHome>) => value as Ready;

describe('useHome', () => {
  it('家族名と、子どもごとの前回からの経過時間を出す。記録がなければ「記録なし」', async () => {
    // 2時間10分30秒前。テストの実行にかかる数ミリ秒で、分の境目をまたがないように
    const lastFed = new Date(Date.now() - (2 * 60 + 10) * 60_000 - 30_000).toISOString();
    const board = dashboard({
      server_time: new Date().toISOString(),
      recent_feedings: [feeding({ id: 'f0', child_id: AO.id, fed_at: lastFed, amount_ml: 120 })],
    });
    const { result } = await renderHome(board);

    const [ao, momo] = ready(result.current).childViews;
    expect(ao).toMatchObject({ name: 'あお', elapsed: '2時間10分前', lastDetail: 'ミルク 120ml' });
    expect(momo).toMatchObject({ name: 'もも', elapsed: null });
    expect(ready(result.current).familyName).toBe('山田家');
    expect(ready(result.current).rows[0]).toMatchObject({ recorder: 'パパ', items: [{ name: 'あお', detail: 'ミルク 120ml' }] });
  });

  it('家族で共有していることを、呼び名で出す', async () => {
    const { result } = await renderHome();

    await waitFor(() => expect(ready(result.current).sharing).toBe('ママ・パパで共有中'));
  });

  describe('操作がなく、取り込みを止めている間', () => {
    // テストの環境の AppState では、アプリが前面にあることになっていない。ポーリングは前面にある間だけ動く
    const appState = AppState as { currentState: unknown };
    const original = appState.currentState;
    beforeEach(() => {
      appState.currentState = 'active';
    });
    afterEach(() => {
      appState.currentState = original;
      jest.useRealTimers();
    });

    // 開いた時点のタイマーは本物の時計で動いているので、偽の時計に替えてから触り、数え直させる
    async function leaveIdle(home: Awaited<ReturnType<typeof renderHome>>) {
      jest.useFakeTimers();
      await act(() => ready(home.result.current).onTouch());
      await act(() => jest.advanceTimersByTime(IDLE_TIMEOUT_MS));
    }

    it('止めたことと、最後に取り込めた時刻を出す。触ると消して、すぐ取り直す', async () => {
      const home = await renderHome();
      await waitFor(() => expect(ready(home.result.current).sharing).not.toBeNull());
      expect(ready(home.result.current).idle).toBeNull();

      await leaveIdle(home);
      const updatedAt = new Date(home.queryClient.getQueryState(dashboardKeys.all)!.dataUpdatedAt);
      const since = `${updatedAt.getHours()}:${String(updatedAt.getMinutes()).padStart(2, '0')}`;
      expect(ready(home.result.current).idle).toEqual({ since });

      const fetched = dashboardRequests();
      await act(() => ready(home.result.current).onTouch());
      expect(ready(home.result.current).idle).toBeNull();
      await waitFor(() => expect(dashboardRequests()).toBeGreaterThan(fetched));
    });

    it('家族が1人なら、取り込むものがないので出さない', async () => {
      const home = await renderHome(dashboard(), { 'GET /v1/family': [[200, { ...FAMILY, members: [member('u1', 'ママ')] }]] });
      await waitFor(() => expect(home.queryClient.getQueryState(['family', 'detail'])?.status).toBe('success'));

      await leaveIdle(home);
      expect(ready(home.result.current).idle).toBeNull();
    });
  });

  it('家族のメンバーが取れなくても、ホームは出す', async () => {
    const { result, queryClient } = await renderHome(dashboard(), { 'GET /v1/family': [[500, { error: { code: 'internal' } }]] });

    await waitFor(() => expect(queryClient.getQueryState(['family', 'detail'])?.status).toBe('error'));
    expect(ready(result.current).childViews).toHaveLength(2);
    expect(ready(result.current).sharing).toBeNull();
  });

  it('子どもの人数で、配置と「全員」ボタンを変える', async () => {
    const one = await renderHome(dashboard({ children: [AO] }));
    expect(ready(one.result.current)).toMatchObject({ layout: 'one', allButton: null });

    const two = await renderHome();
    expect(ready(two.result.current)).toMatchObject({ layout: 'two', allButton: { label: 'ふたりに授乳' } });

    const four = [AO, MOMO, child({ id: 'c3', name: 'そら', position: 2 }), child({ id: 'c4', name: 'はな', position: 3 })];
    const many = await renderHome(dashboard({ children: four }));
    expect(ready(many.result.current)).toMatchObject({ layout: 'many', allButton: { label: 'みんなに授乳' } });
  });

  it('押すと、確認なしで記録し、振動して「記録しました」を出す。ボタンはしばらく押せない', async () => {
    const created = feeding({ id: 'f1', child_id: AO.id, fed_at: new Date().toISOString(), operation_id: 'op1', recorded_by: { id: 'u1', name: 'ママ' } });
    const { result } = await renderHome(dashboard(), { 'POST /v1/feedings': [[201, feedingResult('op1', [created])]] });

    await act(async () => ready(result.current).onFeed(AO.id));

    expect(Haptics.notificationAsync).toHaveBeenCalled();
    expect(ready(result.current).childViews[0]).toMatchObject({ cooling: true, elapsed: 'たった今' });
    expect(ready(result.current).recordedBar).toMatchObject({ title: '記録しました', selectedKind: 'formula' });
    await waitFor(() => expect(ready(result.current).recordedBar?.canChangeKind).toBe(true));

    // 押せない間のタップは、記録しない
    await act(async () => ready(result.current).onFeed(AO.id));
    expect(fetchMock.mock.calls.filter(([, init]) => init.method === 'POST')).toHaveLength(1);
  });

  it('「ふたりに授乳」は、子ごとの種類を出す', async () => {
    const at = new Date().toISOString();
    const pair = [
      feeding({ id: 'f1', child_id: AO.id, fed_at: at, operation_id: 'op1' }),
      feeding({ id: 'f2', child_id: MOMO.id, fed_at: at, operation_id: 'op1', kind: 'mixed' }),
    ];
    const { result } = await renderHome(dashboard(), { 'POST /v1/feedings': [[201, feedingResult('op1', pair)]] });

    await act(async () => ready(result.current).onFeedAll());

    expect(ready(result.current).recordedBar).toMatchObject({
      title: 'ふたりに記録しました',
      kinds: [
        { name: 'あお', kind: 'ミルク' },
        { name: 'もも', kind: '混合' },
      ],
      selectedKind: null,
    });
    expect(ready(result.current).rows[0].items.map((item) => item.name)).toEqual(['あお', 'もも']);
  });

  it('パートナーが直前に記録していたら、記録した上で知らせる', async () => {
    const created = feeding({ id: 'f1', child_id: AO.id, fed_at: new Date().toISOString(), operation_id: 'op1' });
    const warning = { code: 'possibly_duplicate' as const, child_id: AO.id, by: { name: 'パパ' }, seconds_ago: 130 };
    const { result } = await renderHome(dashboard(), { 'POST /v1/feedings': [[201, feedingResult('op1', [created], [warning])]] });

    await act(async () => ready(result.current).onFeed(AO.id));

    await waitFor(() => expect(ready(result.current).recordedBar?.warnings).toEqual(['パパが2分前に記録済みです']));
  });

  it('取り消すと、「記録しました」を閉じて、記録を消す', async () => {
    const created = feeding({ id: 'f1', child_id: AO.id, fed_at: new Date().toISOString(), operation_id: 'op1' });
    const { result } = await renderHome(dashboard(), {
      'POST /v1/feedings': [[201, feedingResult('op1', [created])]],
      'DELETE /v1/feedings/operations/op1': [[204]],
    });

    await act(async () => ready(result.current).onFeed(AO.id));
    await waitFor(() => expect(ready(result.current).recordedBar?.canChangeKind).toBe(true));
    await act(async () => ready(result.current).onUndo());

    expect(ready(result.current).recordedBar).toBeNull();
    expect(ready(result.current).rows).toEqual([]);
    expect(ready(result.current).childViews[0].elapsed).toBeNull();
  });

  it('押した記録が、ホームに現れた後に履歴で削除されたら、ホームからも消す', async () => {
    const created = feeding({ id: 'f1', child_id: AO.id, fed_at: new Date().toISOString(), operation_id: 'op1' });
    // 初め(記録なし)→ 記録した後(現れる)→ 履歴で削除した後(消える)
    const { result, queryClient } = await renderHome(dashboard(), {
      'GET /v1/dashboard': [[200, dashboard()], [200, dashboard({ recent_feedings: [created] })], [200, dashboard()]],
      'POST /v1/feedings': [[201, feedingResult('op1', [created])]],
    });

    await act(async () => ready(result.current).onFeed(AO.id));
    await waitFor(() => expect(fetchMock.mock.calls.filter(([url]) => String(url).endsWith('/v1/dashboard'))).toHaveLength(2));
    expect(ready(result.current).rows).toHaveLength(1);

    // 履歴の削除は、ホームの内容を取り直させる
    await act(async () => queryClient.invalidateQueries({ queryKey: dashboardKeys.all }));

    await waitFor(() => expect(ready(result.current).rows).toEqual([]));
    expect(ready(result.current).childViews[0].elapsed).toBeNull();
  });

  describe('「押したら量の入力を開く」(F-FEED-12)', () => {
    const created = () => feeding({ id: 'f1', child_id: AO.id, fed_at: new Date().toISOString(), operation_id: 'op1' });

    it('オンなら、記録が届いたら量の入力を開く。帯は残し、取り消せる', async () => {
      await saveDeviceSettings({ ...DEFAULT_DEVICE_SETTINGS, autoOpenEditor: true });
      const { result } = await renderHome(dashboard(), { 'POST /v1/feedings': [[201, feedingResult('op1', [created()])]] });

      await act(async () => ready(result.current).onFeed(AO.id));

      await waitFor(() => expect(ready(result.current).editor?.title).toBe('あおの量と種類'));
      expect(ready(result.current).recordedBar).not.toBeNull();
    });

    it('オフ(既定)なら、開かない', async () => {
      const { result } = await renderHome(dashboard(), { 'POST /v1/feedings': [[201, feedingResult('op1', [created()])]] });

      await act(async () => ready(result.current).onFeed(AO.id));
      await waitFor(() => expect(ready(result.current).recordedBar?.canEdit).toBe(true));

      expect(ready(result.current).editor).toBeNull();
    });

    it('重複の知らせがあれば、読めるよう開かない', async () => {
      await saveDeviceSettings({ ...DEFAULT_DEVICE_SETTINGS, autoOpenEditor: true });
      const warning = { code: 'possibly_duplicate' as const, child_id: AO.id, by: { name: 'パパ' }, seconds_ago: 30 };
      const { result } = await renderHome(dashboard(), {
        'POST /v1/feedings': [[201, feedingResult('op1', [created()], [warning])]],
      });

      await act(async () => ready(result.current).onFeed(AO.id));
      await waitFor(() => expect(ready(result.current).recordedBar?.warnings).toHaveLength(1));

      expect(ready(result.current).editor).toBeNull();
    });
  });

  it('「直す」で、全員分の量と種類を1画面で直せる', async () => {
    const at = new Date().toISOString();
    const pair = [
      feeding({ id: 'f1', child_id: AO.id, fed_at: at, operation_id: 'op1' }),
      feeding({ id: 'f2', child_id: MOMO.id, fed_at: at, operation_id: 'op1', kind: 'mixed' }),
    ];
    const board = dashboard({
      children: [{ ...AO, amount_suggestions: { formula: { last_ml: 120, frequent_ml: [120] } } }, MOMO],
    });
    const { result } = await renderHome(board, {
      'POST /v1/feedings': [[201, feedingResult('op1', pair)]],
      'PATCH /v1/feedings/f1': [[200, { ...pair[0], amount_ml: 130 }]],
      'PATCH /v1/feedings/f2': [[200, { ...pair[1], amount_ml: 40 }]],
    });

    await act(async () => ready(result.current).onFeedAll());
    await waitFor(() => expect(ready(result.current).recordedBar).toMatchObject({ editLabel: '直す', canEdit: true }));
    await act(async () => ready(result.current).onOpenEditor());

    const editor = ready(result.current).editor!;
    expect(editor.title).toBe('ふたりの記録を直す');
    expect(editor.items.map((item) => [item.childName, item.kind, item.suggestions.formula?.last_ml])).toEqual([
      ['あお', 'formula', 120],
      ['もも', 'mixed', undefined],
    ]);
    expect(ready(result.current).recordedBar).toBeNull();

    await act(async () =>
      ready(result.current).onSaveEditor({ f1: { kind: 'formula', amount_ml: 130 }, f2: { kind: 'mixed', amount_ml: 40 } }),
    );

    expect(ready(result.current).editor).toBeNull();
    expect(ready(result.current).rows[0].items.map((item) => item.detail)).toEqual(['ミルク 130ml', '混合 40ml']);
    await waitFor(() => expect(fetchMock.mock.calls.filter(([, init]) => init.method === 'PATCH')).toHaveLength(2));
  });

  describe('通信できないとき(design.md 4.9)', () => {
    const offline = new TypeError('Network request failed');

    it('取り直しが通信の失敗で止まったら知らせ、つながったら未送信の記録を自動で送る', async () => {
      const created = feeding({ id: 'f1', child_id: AO.id, fed_at: new Date().toISOString(), operation_id: 'op1' });
      const { result, queryClient } = await renderHome(dashboard(), {
        'GET /v1/dashboard': [[200, dashboard()], offline],
        'POST /v1/feedings': [offline, offline, offline, offline, [201, feedingResult('op1', [created])]],
      });
      expect(ready(result.current).offline).toBeNull();

      await act(async () => ready(result.current).onFeed(AO.id));
      await waitFor(() => expect(ready(result.current).rows[0].status).toBe('unsent'));

      await act(() => queryClient.refetchQueries({ queryKey: dashboardKeys.all }));
      await waitFor(() => expect(ready(result.current).offline).toEqual({ pending: true }));

      serve({
        'GET /v1/me': [[200, ME]],
        'GET /v1/dashboard': [[200, dashboard()]],
        'POST /v1/feedings': [[201, feedingResult('op1', [created])]],
      });
      await act(() => queryClient.refetchQueries({ queryKey: dashboardKeys.all }));

      await waitFor(() => expect(ready(result.current).offline).toBeNull());
      await waitFor(() => expect(ready(result.current).rows[0].status).toBe('sent'));
    });
  });
});

describe('sharingLabel', () => {
  it('1人なら出さない。2人なら呼び名、3人以上や呼び名のない人がいれば人数', () => {
    expect(sharingLabel([member('u1', 'ママ')])).toBeNull();
    expect(sharingLabel([member('u1', 'ママ'), member('u2', 'パパ')])).toBe('ママ・パパで共有中');
    expect(sharingLabel([member('u1', 'ママ'), member('u2', null)])).toBe('2人で共有中');
    expect(sharingLabel([member('u1', 'ママ'), member('u2', 'パパ'), member('u3', 'ばあば')])).toBe('3人で共有中');
  });
});
