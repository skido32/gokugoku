import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import type { ReactNode } from 'react';

import { createQueryClient } from '@/lib/query-client';

// jest.setup.ts の、メモリ上の安全な保管場所
export const secureStore: Map<string, string> = (SecureStore as unknown as { __store: Map<string, string> }).__store;

export const TOKEN_KEY = 'gokugoku.session_token';

const clients: QueryClient[] = [];

// TanStack Query を使うフック・画面を、テストで描画するための包み
export function createWrapper() {
  const queryClient = createQueryClient({ retryDelay: 0 });
  clients.push(queryClient);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return { queryClient, wrapper };
}

// fetch を置き換え、API の応答を順に返す
export const fetchMock = jest.fn();

export function respond(status: number, body?: unknown) {
  fetchMock.mockResolvedValueOnce(new Response(body === undefined ? null : JSON.stringify(body), { status }));
}

export function requestOf(index: number): { url: string; method: string; headers: Record<string, string>; body: unknown } {
  const [url, init] = fetchMock.mock.calls[index];
  return { url, method: init.method, headers: init.headers, body: init.body ? JSON.parse(init.body) : undefined };
}

// 指定したメソッドの、最初のリクエスト
export function requestWith(method: string) {
  const index = fetchMock.mock.calls.findIndex(([, init]) => init.method === method);
  if (index === -1) throw new Error(`${method} のリクエストがありません`);
  return requestOf(index);
}

beforeEach(() => {
  jest.clearAllMocks();
  secureStore.clear();
  AsyncStorage.clear();
  fetchMock.mockReset();
  globalThis.fetch = fetchMock;
});

afterEach(() => {
  // キャッシュの片付けの待ちが残ると、Jest が終わらない
  clients.splice(0).forEach((client) => client.clear());
});

// 呼ばれる順が決まらないとき(画面が自分の情報も取り直す など)は、メソッドとパスで応答を決める。
// 応答を並べると順に返し、最後のものを繰り返す。Error を入れると、通信できなかったことにする
type Reply = [status: number, body?: unknown, headers?: Record<string, string>] | Error;

export function serve(routes: Record<string, Reply[]>) {
  const counts: Record<string, number> = {};
  fetchMock.mockImplementation(async (url: string, init: RequestInit) => {
    const key = `${init.method} ${url.replace(/^https?:\/\/[^/]+/, '')}`;
    const replies = routes[key];
    if (!replies) throw new Error(`想定していないリクエスト: ${key}`);
    const index = (counts[key] = (counts[key] ?? -1) + 1);
    const reply = replies[Math.min(index, replies.length - 1)];
    if (reply instanceof Error) throw reply;
    const [status, body, headers] = reply;
    return new Response(body === undefined ? null : JSON.stringify(body), { status, headers });
  });
}
