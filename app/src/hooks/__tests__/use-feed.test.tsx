import { act, renderHook, waitFor } from '@testing-library/react-native';

import { useFeed } from '@/hooks/use-feed';
import { sessionKeys } from '@/hooks/use-session';
import { mergeFeedings } from '@/lib/home-view';
import { AO, ME, MOMO, dashboard, feeding, feedingResult } from '@/test/fixtures';
import { createWrapper, fetchMock, requestOf, serve } from '@/test/helpers';

// 送り直しの待ち時間をなくす
jest.mock('@/lib/retry', () => {
  const actual = jest.requireActual('@/lib/retry');
  return { ...actual, withRetry: (fn: () => Promise<unknown>) => actual.withRetry(fn, [0, 0, 0]) };
});

const offline = new TypeError('Network request failed');
const created = feeding({ id: 'f1', child_id: AO.id, fed_at: '2026-11-30T10:00:00Z', operation_id: 'op1' });

async function renderFeed() {
  const { queryClient, wrapper } = createWrapper();
  queryClient.setQueryData(sessionKeys.token, 'token');
  const hook = await renderHook(() => useFeed({ offset: 30_000 }), { wrapper });
  const view = () => mergeFeedings(dashboard(), hook.result.current.overlay, ME);
  return { ...hook, view };
}

describe('useFeed', () => {
  it('押した瞬間に仮の記録を出し、時刻はサーバーの時刻に合わせて送る', async () => {
    serve({ 'POST /v1/feedings': [[201, feedingResult('op1', [created])]] });
    const { result, view } = await renderFeed();
    const before = Date.now();

    await act(async () => {
      result.current.feed([AO.id]);
    });

    expect(view()[0]).toMatchObject({ child_id: AO.id, status: expect.stringMatching(/sending|sent/) });
    await waitFor(() => expect(view()[0]).toMatchObject({ id: 'f1', status: 'sent' }));
    const body = requestOf(0).body as { client_request_id: string; child_ids: string[]; fed_at: string };
    expect(body.child_ids).toEqual([AO.id]);
    expect(Date.parse(body.fed_at) - before).toBeGreaterThanOrEqual(30_000);
  });

  it('届かなければ自動で送り直し、それでもだめなら「未送信」。再送は同じ client_request_id で送る', async () => {
    serve({ 'POST /v1/feedings': [offline, offline, offline, offline, [200, feedingResult('op1', [created])]] });
    const { result, view } = await renderFeed();

    let clientRequestId = '';
    await act(async () => {
      clientRequestId = result.current.feed([AO.id]).clientRequestId;
    });
    await waitFor(() => expect(view()[0].status).toBe('unsent'));
    expect(fetchMock).toHaveBeenCalledTimes(4);

    await act(async () => result.current.resend(clientRequestId));

    await waitFor(() => expect(view()[0]).toMatchObject({ id: 'f1', status: 'sent' }));
    const ids = fetchMock.mock.calls.map(([, init]) => JSON.parse(init.body).client_request_id);
    expect(new Set(ids)).toEqual(new Set([clientRequestId]));
  });

  it('子どもが削除されていた など(4xx)は、仮の記録を消して知らせる', async () => {
    serve({ 'POST /v1/feedings': [[404, { error: { code: 'not_found', message: 'Not Found' } }]], 'GET /v1/dashboard': [[200, dashboard()]] });
    const { result, view } = await renderFeed();

    await act(async () => {
      result.current.feed([AO.id]);
    });

    await waitFor(() => expect(result.current.error).toMatch(/記録できませんでした。.*もう一度押してください/));
    expect(view()).toEqual([]);
  });

  it('取り消すと、すぐに消し、操作ごと削除する(「全員」はまとめて)', async () => {
    const pair = [created, feeding({ id: 'f2', child_id: MOMO.id, fed_at: created.fed_at, operation_id: 'op1' })];
    serve({ 'POST /v1/feedings': [[201, feedingResult('op1', pair)]], 'DELETE /v1/feedings/operations/op1': [[204]] });
    const { result, view } = await renderFeed();

    let clientRequestId = '';
    await act(async () => {
      clientRequestId = result.current.feed([AO.id, MOMO.id]).clientRequestId;
    });
    await waitFor(() => expect(view()).toHaveLength(2));
    await act(async () => result.current.undo(clientRequestId));

    expect(view()).toEqual([]);
    await waitFor(() => expect(fetchMock.mock.calls.some(([, init]) => init.method === 'DELETE')).toBe(true));
  });

  it('送信中に取り消したら、応答を待ってから削除する', async () => {
    let reply: (response: Response) => void = () => undefined;
    fetchMock.mockImplementation((url: string, init: RequestInit) =>
      init.method === 'POST'
        ? new Promise<Response>((resolve) => (reply = resolve))
        : Promise.resolve(new Response(null, { status: url.includes('/operations/') ? 204 : 200 })),
    );
    const { result, view } = await renderFeed();

    let clientRequestId = '';
    await act(async () => {
      clientRequestId = result.current.feed([AO.id]).clientRequestId;
    });
    await act(async () => result.current.undo(clientRequestId));
    expect(view()).toEqual([]);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await act(async () => reply(new Response(JSON.stringify(feedingResult('op1', [created])), { status: 201 })));

    await waitFor(() => expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith('/v1/feedings/operations/op1'))).toBe(true));
    expect(view()).toEqual([]);
  });

  it('量を入れると、種類と量を PATCH で送る', async () => {
    serve({
      'POST /v1/feedings': [[201, feedingResult('op1', [created])]],
      'PATCH /v1/feedings/f1': [[200, { ...created, amount_ml: 140 }]],
      'GET /v1/dashboard': [[200, dashboard()]],
    });
    const { result, view } = await renderFeed();

    let clientRequestId = '';
    await act(async () => {
      clientRequestId = result.current.feed([AO.id]).clientRequestId;
    });
    await waitFor(() => expect(view()[0].status).toBe('sent'));
    await act(async () => result.current.edit(clientRequestId, { f1: { kind: 'formula', amount_ml: 140 } }));

    expect(view()[0].amount_ml).toBe(140);
    await waitFor(() => expect(fetchMock.mock.calls.some(([, init]) => init.method === 'PATCH')).toBe(true));
    const patch = fetchMock.mock.calls.find(([, init]) => init.method === 'PATCH')!;
    expect(JSON.parse(patch[1].body)).toEqual({ feeding: { kind: 'formula', amount_ml: 140 } });
  });

  it('直せなければ、元に戻して知らせる', async () => {
    serve({
      'POST /v1/feedings': [[201, feedingResult('op1', [created])]],
      'PATCH /v1/feedings/f1': [[422, { error: { code: 'validation_failed', message: 'x' } }]],
    });
    const { result, view } = await renderFeed();

    let clientRequestId = '';
    await act(async () => {
      clientRequestId = result.current.feed([AO.id]).clientRequestId;
    });
    await waitFor(() => expect(view()[0].status).toBe('sent'));
    await act(async () => result.current.edit(clientRequestId, { f1: { kind: 'formula', amount_ml: 140 } }));

    await waitFor(() => expect(result.current.error).toMatch(/直せませんでした/));
    expect(view()[0].amount_ml).toBeNull();
  });

  it('種類を変えると、すぐに出し、記録ごとに PATCH を送る', async () => {
    serve({
      'POST /v1/feedings': [[201, feedingResult('op1', [{ ...created, amount_ml: 100 }])]],
      'PATCH /v1/feedings/f1': [[200, { ...created, kind: 'breast', amount_ml: null }]],
      'GET /v1/dashboard': [[200, dashboard()]],
    });
    const { result, view } = await renderFeed();

    let clientRequestId = '';
    await act(async () => {
      clientRequestId = result.current.feed([AO.id]).clientRequestId;
    });
    await waitFor(() => expect(view()[0].status).toBe('sent'));
    await act(async () => result.current.edit(clientRequestId, { f1: { kind: 'breast' } }));

    expect(view()[0]).toMatchObject({ kind: 'breast', amount_ml: null });
    await waitFor(() => expect(fetchMock.mock.calls.some(([, init]) => init.method === 'PATCH')).toBe(true));
    const patch = fetchMock.mock.calls.find(([, init]) => init.method === 'PATCH')!;
    expect(JSON.parse(patch[1].body)).toEqual({ feeding: { kind: 'breast' } });
  });
});
