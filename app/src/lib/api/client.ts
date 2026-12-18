import { apiBaseUrl } from './config';

// API のエラー(design.md 3.1 の形式)。code で分岐し、表示の文言はアプリが決める
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly details: Record<string, string[]> = {},
  ) {
    super(`${status} ${code}`);
    this.name = 'ApiError';
  }
}

// 通信できなかった(圏外、サーバーが落ちている など)。再送の対象
export class NetworkError extends Error {
  constructor(cause: unknown) {
    super('network error', { cause });
    this.name = 'NetworkError';
  }
}

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';

type RequestOptions = {
  method?: Method;
  body?: unknown;
  token?: string | null;
};

type Sent = { response: Response; json: unknown };

async function send(path: string, { method = 'GET', body, token, headers: extra = {} }: RequestOptions & { headers?: Record<string, string> }): Promise<Sent> {
  const headers: Record<string, string> = { Accept: 'application/json', ...extra };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl()}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    throw new NetworkError(error);
  }

  if (response.status === 204 || response.status === 304) return { response, json: null };

  const json = await response.json().catch(() => null);
  if (!response.ok) {
    const error = (json as { error?: { code?: string; details?: Record<string, string[]> } } | null)?.error;
    throw new ApiError(response.status, error?.code ?? 'unknown', error?.details ?? {});
  }
  return { response, json };
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { json } = await send(path, options);
  return (json ?? undefined) as T;
}

// ETag つきの GET(ポーリング用)。変化がなければ(304)null を返す。
// iOS は 304 を、端末に保存した前回の応答(200)に置き換えて渡すことがある。中身は前回のままなので、
// 送った ETag と同じ ETag の 200 も、変化なしとして扱う(design.md 3.3)
export async function requestIfChanged<T>(
  path: string,
  { token, etag }: { token: string; etag: string | null },
): Promise<{ data: T; etag: string | null } | null> {
  const { response, json } = await send(path, { token, headers: etag ? { 'If-None-Match': etag } : {} });
  if (response.status === 304) return null;
  const received = response.headers.get('ETag');
  if (etag !== null && received === etag) return null;
  return { data: json as T, etag: received };
}

export function isApiError(error: unknown, code?: string): error is ApiError {
  return error instanceof ApiError && (code === undefined || error.code === code);
}
