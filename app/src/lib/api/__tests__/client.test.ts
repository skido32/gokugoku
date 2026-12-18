import { ApiError, NetworkError, request, requestIfChanged } from '@/lib/api/client';

const fetchMock = jest.fn();

beforeEach(() => {
  fetchMock.mockReset();
  globalThis.fetch = fetchMock;
});

function respond(status: number, body?: unknown) {
  fetchMock.mockResolvedValueOnce(
    new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }),
  );
}

describe('request', () => {
  it('トークンを Bearer で送り、本文を JSON にする', async () => {
    respond(200, { ok: true });

    await expect(request('/v1/me', { method: 'PATCH', token: 'secret', body: { user: { name: 'ママ' } } })).resolves.toEqual({ ok: true });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/v1\/me$/);
    expect(init.method).toBe('PATCH');
    expect(init.headers.Authorization).toBe('Bearer secret');
    expect(JSON.parse(init.body)).toEqual({ user: { name: 'ママ' } });
  });

  it('トークンがなければ Authorization を付けない', async () => {
    respond(201, { token: 't' });

    await request('/v1/accounts', { method: 'POST' });

    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBeUndefined();
  });

  it('エラーは code と details を持つ ApiError になる', async () => {
    respond(422, { error: { code: 'validation_failed', message: 'Unprocessable Content', details: { name: ['too_long'] } } });

    const error = await request('/v1/me').catch((e) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 422, code: 'validation_failed', details: { name: ['too_long'] } });
  });

  it('本文のないエラーでも ApiError になる', async () => {
    fetchMock.mockResolvedValueOnce(new Response('Bad Gateway', { status: 502 }));

    await expect(request('/v1/me')).rejects.toMatchObject({ status: 502, code: 'unknown' });
  });

  it('204 は undefined を返す', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));

    await expect(request('/v1/me', { method: 'DELETE' })).resolves.toBeUndefined();
  });

  it('通信できなければ NetworkError になる', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Network request failed'));

    await expect(request('/v1/me')).rejects.toBeInstanceOf(NetworkError);
  });
});

describe('requestIfChanged(ポーリング)', () => {
  it('前回の ETag を送り、304 なら null を返す', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 304 }));

    await expect(requestIfChanged('/v1/dashboard', { token: 't', etag: 'W/"abc"' })).resolves.toBeNull();
    expect(fetchMock.mock.calls[0][1].headers['If-None-Match']).toBe('W/"abc"');
  });

  it('変化があれば、内容と新しい ETag を返す', async () => {
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ ok: true }), { status: 200, headers: { ETag: 'W/"new"' } }));

    await expect(requestIfChanged('/v1/dashboard', { token: 't', etag: null })).resolves.toEqual({ data: { ok: true }, etag: 'W/"new"' });
    expect(fetchMock.mock.calls[0][1].headers['If-None-Match']).toBeUndefined();
  });

  it('送った ETag と同じ ETag の 200(iOS が 304 を、保存していた前回の応答に置き換えたもの)は、304 と同じに null を返す', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ server_time: '2026-12-19T06:15:00Z' }), { status: 200, headers: { ETag: 'W/"abc"' } }),
    );

    await expect(requestIfChanged('/v1/dashboard', { token: 't', etag: 'W/"abc"' })).resolves.toBeNull();
  });
});
