import { act, renderHook, waitFor } from '@testing-library/react-native';

import { useHistory } from '@/components/pages/History/hooks';
import { sessionKeys } from '@/hooks/use-session';
import { answerConfirm } from '@/test/confirm';
import { AO, MOMO, dashboard, feeding, feedingResult } from '@/test/fixtures';
import { createWrapper, fetchMock, serve } from '@/test/helpers';

jest.mock('expo-router', () => ({ useIsFocused: () => true }));

const FAMILY = { id: 'f1', name: '山田家', time_zone: 'Asia/Tokyo', members: [] };
const at = (minutesAgo: number) => new Date(Date.now() - minutesAgo * 60_000).toISOString();

const PAIR = [
  feeding({ id: 'f1', child_id: AO.id, fed_at: at(30), operation_id: 'op1', amount_ml: 100 }),
  feeding({ id: 'f2', child_id: MOMO.id, fed_at: at(30), operation_id: 'op1', kind: 'mixed', amount_ml: 40 }),
];
const OLDER = feeding({ id: 'f3', child_id: AO.id, fed_at: at(200), operation_id: 'op2', kind: 'breast' });

async function renderHistory(routes: Parameters<typeof serve>[0] = {}) {
  serve({
    'GET /v1/dashboard': [[200, dashboard({ server_time: new Date().toISOString() })]],
    'GET /v1/family': [[200, FAMILY]],
    'GET /v1/feedings': [[200, { feedings: PAIR, cursor: 'next' }]],
    'GET /v1/feedings?cursor=next': [[200, { feedings: [OLDER], cursor: null }]],
    ...routes,
  });
  const { queryClient, wrapper } = createWrapper();
  queryClient.setQueryData(sessionKeys.token, 'token');
  const hook = await renderHook(() => useHistory(), { wrapper });
  await waitFor(() => expect(hook.result.current.status).toBe('ready'));
  return { ...hook, queryClient };
}

// 指定したメソッドの応答を返さないままにする(応答を待たずに一覧に出ることを確かめる)
function holdResponses(method: string) {
  const base = fetchMock.getMockImplementation()!;
  fetchMock.mockImplementation((url: string, init: RequestInit) => (init.method === method ? new Promise(() => undefined) : base(url, init)));
}

const patches = () =>
  fetchMock.mock.calls
    .filter(([, init]) => init.method === 'PATCH')
    .map(([url, init]) => [url.replace(/^https?:\/\/[^/]+/, ''), JSON.parse(init.body)]);

describe('useHistory', () => {
  it('「全員」の記録を1行にまとめ、子どもの並び順で、種類・量・記録者を出す', async () => {
    const { result } = await renderHistory();

    const [row] = result.current.sections.flatMap((section) => section.data);
    expect(row.items.map((item) => `${item.name} ${item.detail}`)).toEqual(['あお ミルク 100ml', 'もも 混合 40ml']);
    expect(row.recorder).toBe('パパ');
    expect(result.current.hasMore).toBe(true);
  });

  it('続きを読み込む', async () => {
    const { result } = await renderHistory();

    await act(() => result.current.onLoadMore());

    await waitFor(() => expect(result.current.sections.flatMap((section) => section.data)).toHaveLength(2));
    expect(result.current.hasMore).toBe(false);
  });

  it('子どもで絞り込むと、その子の記録だけを出す(「全員」の行も、その子の分だけ)', async () => {
    const { result } = await renderHistory();
    await act(() => result.current.onLoadMore());
    await waitFor(() => expect(result.current.hasMore).toBe(false));

    expect(result.current.filters?.map((filter) => filter.name)).toEqual(['すべて', 'あお', 'もも']);
    expect(result.current.selectedChild).toBeNull();

    await act(() => result.current.onSelectChild(MOMO.id));

    const rows = result.current.sections.flatMap((section) => section.data);
    expect(rows.map((row) => row.items.map((item) => `${item.name} ${item.detail}`))).toEqual([['もも 混合 40ml']]);
    expect(result.current.selectedChild).toBe(MOMO.id);

    await act(() => result.current.onSelectChild(null));

    expect(result.current.sections.flatMap((section) => section.data)).toHaveLength(2);
  });

  it('選んでいた子がいなくなったら、「すべて」に戻す', async () => {
    const { result } = await renderHistory();
    await act(() => result.current.onSelectChild('gone'));

    expect(result.current.selectedChild).toBeNull();
    expect(result.current.sections.flatMap((section) => section.data)).toHaveLength(1);
  });

  it('子どもが1人なら、絞り込みを出さない', async () => {
    const { result } = await renderHistory({ 'GET /v1/dashboard': [[200, dashboard({ server_time: new Date().toISOString(), children: [AO] })]] });

    expect(result.current.filters).toBeNull();
  });

  it('後追いの記録は、最初はだれも選ばない。子どもが1人か、絞り込んでいれば、その子を選んでおく', async () => {
    const twins = await renderHistory();
    await act(() => twins.result.current.onSelectChild(MOMO.id));
    await act(() => twins.result.current.onAdd());
    expect(twins.result.current.add?.initialChildIds).toEqual([MOMO.id]);

    const single = await renderHistory({ 'GET /v1/dashboard': [[200, dashboard({ server_time: new Date().toISOString(), children: [AO] })]] });
    await act(() => single.result.current.onAdd());
    expect(single.result.current.add?.initialChildIds).toEqual([AO.id]);
  });

  describe('日ごとの回数', () => {
    // 日本時間の正午(日の区切りから遠い時刻にする)
    const noon = (day: number, hour = 12) => new Date(Date.UTC(2026, 10, day, hour - 9)).toISOString();
    const DAYS = {
      'GET /v1/feedings': [
        [
          200,
          {
            feedings: [
              feeding({ id: 'a1', child_id: AO.id, fed_at: noon(28, 15), operation_id: 'both' }),
              feeding({ id: 'm1', child_id: MOMO.id, fed_at: noon(28, 15), operation_id: 'both' }),
              feeding({ id: 'a2', child_id: AO.id, fed_at: noon(28, 9) }),
              feeding({ id: 'a3', child_id: AO.id, fed_at: noon(27, 20) }),
            ],
            cursor: 'next',
          },
        ],
      ],
      'GET /v1/feedings?cursor=next': [
        [
          200,
          {
            feedings: [feeding({ id: 'm2', child_id: MOMO.id, fed_at: noon(27, 8) }), feeding({ id: 'a4', child_id: AO.id, fed_at: noon(26) })],
            cursor: null,
          },
        ],
      ],
    } satisfies Parameters<typeof serve>[0];
    const counts = (sections: { title: string; counts: string | null }[]) => sections.map((section) => section.counts);

    it('子どもごとに数え、「全員」の記録は子どもそれぞれに1回と数える。読み終わっていない日は出さない', async () => {
      const { result } = await renderHistory(DAYS);

      expect(counts(result.current.sections)).toEqual(['あお 2回・もも 1回', null]);

      await act(() => result.current.onLoadMore());
      await waitFor(() => expect(result.current.hasMore).toBe(false));

      expect(counts(result.current.sections)).toEqual(['あお 2回・もも 1回', 'あお 1回・もも 1回', 'あお 1回・もも 0回']);
    });

    it('絞り込んでいれば、その子の回数だけを出す', async () => {
      const { result } = await renderHistory(DAYS);
      await act(() => result.current.onLoadMore());
      await waitFor(() => expect(result.current.hasMore).toBe(false));

      await act(() => result.current.onSelectChild(MOMO.id));

      expect(counts(result.current.sections)).toEqual(['もも 1回', 'もも 1回']);
    });

    it('読み込んだ範囲より古い記録を足しても、途中までの日は数えない', async () => {
      const { result } = await renderHistory(DAYS);
      holdResponses('GET');

      const late = feeding({ id: 'old', child_id: MOMO.id, fed_at: noon(20), operation_id: 'old' });
      await act(() => result.current.onCreated(feedingResult('old', [late])));

      await waitFor(() => expect(result.current.sections).toHaveLength(3));
      expect(counts(result.current.sections)).toEqual(['あお 2回・もも 1回', null, null]);
    });
  });

  it('開くと、子ごとの今の値と、時刻を選べる範囲(今まで)を渡す', async () => {
    const { result } = await renderHistory();

    await act(() => result.current.onOpen('op1'));

    const editor = result.current.editor!;
    expect(editor.items.map((item) => [item.childName, item.kind, item.amountMl])).toEqual([
      ['あお', 'formula', 100],
      ['もも', 'mixed', 40],
    ]);
    expect(editor.time.fedAt).toBe(PAIR[0].fed_at);
    expect(editor.time.maximumDate.getTime()).toBeLessThanOrEqual(Date.now() + 1000);
  });

  it('保存すると、変えた記録だけを送り、時刻は同じ操作の記録すべてに送る。すぐ一覧に出す', async () => {
    const { result } = await renderHistory();
    holdResponses('PATCH');
    await act(() => result.current.onOpen('op1'));
    const fedAt = at(45);

    await act(() =>
      result.current.onSaveEditor({ f1: { kind: 'formula', amount_ml: 120 }, f2: { kind: 'mixed', amount_ml: 40 } }, fedAt),
    );

    expect(result.current.editor).toBeNull();
    await waitFor(() => expect(result.current.sections[0].data[0].items[0].detail).toBe('ミルク 120ml'));
    await waitFor(() => expect(patches()).toHaveLength(2));
    expect(patches()).toEqual(
      expect.arrayContaining([
        ['/v1/feedings/f1', { feeding: { amount_ml: 120, fed_at: fedAt } }],
        ['/v1/feedings/f2', { feeding: { fed_at: fedAt } }],
      ]),
    );
  });

  it('何も変えていなければ、送らない', async () => {
    const { result } = await renderHistory();
    await act(() => result.current.onOpen('op1'));

    await act(() => result.current.onSaveEditor({ f1: { kind: 'formula', amount_ml: 100 }, f2: { kind: 'mixed', amount_ml: 40 } }, null));

    expect(patches()).toHaveLength(0);
  });

  it('時刻が受け付けられなければ、理由を出し、取り直す', async () => {
    const { result } = await renderHistory({
      'PATCH /v1/feedings/f3': [[422, { error: { code: 'validation_failed', details: { fed_at: ['in_future'] } } }]],
    });
    await act(() => result.current.onLoadMore());
    await waitFor(() => expect(result.current.hasMore).toBe(false));
    await act(() => result.current.onOpen('op2'));

    await act(() => result.current.onSaveEditor({ f3: { kind: 'breast', amount_ml: null } }, at(-10)));

    await waitFor(() => expect(result.current.error).toMatch(/その時刻には記録できません/));
  });

  it('確認してから、操作ごと削除し、すぐ一覧から消す', async () => {
    const alert = answerConfirm('confirm');
    const { result } = await renderHistory();
    holdResponses('DELETE');
    await act(() => result.current.onOpen('op1'));

    await act(() => result.current.onDelete());

    expect(alert).toHaveBeenCalledWith('この記録を削除しますか？', 'あおとももの記録を、まとめて削除します。', expect.anything(), expect.anything());
    await waitFor(() => expect(result.current.sections.flatMap((section) => section.data)).toHaveLength(0));
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(expect.stringMatching(/\/v1\/feedings\/operations\/op1$/), expect.objectContaining({ method: 'DELETE' })),
    );
  });

  it('「全員」の記録のうち、確認してから1人分だけ消す。残りの子は、開いたまま直せる', async () => {
    const alert = answerConfirm('confirm');
    const { result } = await renderHistory();
    holdResponses('DELETE');
    await act(() => result.current.onOpen('op1'));

    await act(() => result.current.onDeleteItem('f2'));

    expect(alert).toHaveBeenCalledWith('ももの記録を削除しますか？', 'あおの記録は残ります。', expect.anything(), expect.anything());
    await waitFor(() => expect(result.current.editor?.items.map((item) => item.childName)).toEqual(['あお']));
    expect(result.current.editor?.title).toBe('あおの記録を直す');
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(expect.stringMatching(/\/v1\/feedings\/f2$/), expect.objectContaining({ method: 'DELETE' })),
    );
  });

  it('1人分を消すのをやめたら、何も消さない', async () => {
    answerConfirm('cancel');
    const { result } = await renderHistory();
    await act(() => result.current.onOpen('op1'));

    await act(() => result.current.onDeleteItem('f2'));

    expect(result.current.editor?.items).toHaveLength(2);
    expect(fetchMock).not.toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ method: 'DELETE' }));
  });

  it('後追いの記録が届いたら、一覧に足し、続けて直せるよう入力を開く', async () => {
    const { result } = await renderHistory();
    await act(() => result.current.onAdd());
    expect(result.current.add?.childOptions.map((option) => option.name)).toEqual(['あお', 'もも']);
    expect(result.current.add?.initialChildIds).toEqual([]);
    holdResponses('GET');

    const late = feeding({ id: 'f9', child_id: MOMO.id, fed_at: at(10), operation_id: 'op9' });
    await act(() => result.current.onCreated(feedingResult('op9', [late])));

    expect(result.current.add).toBeNull();
    await waitFor(() => expect(result.current.sections[0].data[0].key).toBe('op9'));
    expect(result.current.editor?.items.map((item) => item.childName)).toEqual(['もも']);
  });

  it('近い時刻に他の人の記録があれば、知らせる', async () => {
    const { result } = await renderHistory();
    holdResponses('GET');
    const late = feeding({ id: 'f9', child_id: MOMO.id, fed_at: at(10), operation_id: 'op9' });
    const warning = { code: 'possibly_duplicate' as const, child_id: MOMO.id, by: { name: 'パパ' }, seconds_ago: 120 };

    await act(() => result.current.onCreated(feedingResult('op9', [late], [warning])));

    expect(result.current.error).toBe('もも: パパが2分前に記録済みです');
  });
});
