import { act, renderHook, waitFor } from '@testing-library/react-native';

import { useAddFeeding } from '@/components/pages/History/AddFeeding/hooks';
import { sessionKeys } from '@/hooks/use-session';
import { AO, MOMO, feeding, feedingResult } from '@/test/fixtures';
import { createWrapper, fetchMock, serve } from '@/test/helpers';

const NOW = new Date('2026-12-01T03:00:00.000Z');
const options = [AO, MOMO].map(({ id, name, color }) => ({ id, name, color }));

async function renderAddFeeding(reply: Parameters<typeof serve>[0][string], initialChildIds = [AO.id, MOMO.id]) {
  serve({ 'POST /v1/feedings': reply });
  const { queryClient, wrapper } = createWrapper();
  queryClient.setQueryData(sessionKeys.token, 'token');
  const onCreated = jest.fn();
  const hook = await renderHook(() => useAddFeeding({ childOptions: options, initialChildIds, now: NOW, onCreated }), { wrapper });
  return { ...hook, onCreated };
}

const posts = () => fetchMock.mock.calls.filter(([, init]) => init.method === 'POST').map(([, init]) => JSON.parse(init.body));

describe('useAddFeeding', () => {
  const created = feedingResult('op9', [feeding({ id: 'f9', child_id: MOMO.id, fed_at: '2026-12-01T01:30:00.000Z' })]);

  it('全員を選び、今の時刻から始める。選べるのは90日前から今まで', async () => {
    const { result } = await renderAddFeeding([[201, created]]);

    expect(result.current.choices.map((choice) => choice.selected)).toEqual([true, true]);
    expect(result.current.fedAt).toEqual(NOW);
    expect(result.current.maximumDate).toEqual(NOW);
    expect(NOW.getTime() - result.current.minimumDate.getTime()).toBeLessThan(90 * 24 * 60 * 60_000);
  });

  it('だれも渡されなければ、だれも選ばずに始め、選ぶまで記録できない', async () => {
    const { result } = await renderAddFeeding([[201, created]], []);

    expect(result.current.choices.map((choice) => choice.selected)).toEqual([false, false]);
    expect(result.current.canSubmit).toBe(false);
  });

  it('選んだ子と時刻で記録する。種類は送らない(いつもの種類)', async () => {
    const { result, onCreated } = await renderAddFeeding([[201, created]]);

    await act(() => result.current.onToggleChild(AO.id));
    await act(() => result.current.onChangeFedAt(new Date('2026-12-01T01:30:00.000Z')));
    await act(() => result.current.onSubmit());

    await waitFor(() => expect(onCreated).toHaveBeenCalledWith(created));
    const [body] = posts();
    expect(body).toEqual({ client_request_id: expect.any(String), child_ids: [MOMO.id], fed_at: '2026-12-01T01:30:00.000Z' });
  });

  it('誰も選ばなければ、記録できない', async () => {
    const { result } = await renderAddFeeding([[201, created]], [AO.id]);

    await act(() => result.current.onToggleChild(AO.id));
    await act(() => result.current.onSubmit());

    expect(result.current.canSubmit).toBe(false);
    expect(posts()).toHaveLength(0);
  });

  it('押し直しても、同じキーで送る(二重に記録しない)', async () => {
    const offline = new TypeError('Network request failed');
    const { result, onCreated } = await renderAddFeeding([offline, offline, offline, offline, [201, created]]);

    await act(() => result.current.onSubmit());
    await waitFor(() => expect(result.current.error).toMatch(/通信できませんでした/), { timeout: 10_000 });
    await act(() => result.current.onSubmit());

    await waitFor(() => expect(onCreated).toHaveBeenCalled(), { timeout: 10_000 });
    expect(new Set(posts().map((body) => body.client_request_id)).size).toBe(1);
  }, 20_000);

  it('時刻が受け付けられなければ、理由を出す', async () => {
    const { result } = await renderAddFeeding([[422, { error: { code: 'validation_failed', details: { fed_at: ['too_old'] } } }]]);

    await act(() => result.current.onSubmit());

    await waitFor(() => expect(result.current.error).toMatch(/その時刻には記録できません/));
  });
});
