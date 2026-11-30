import { request } from './client';
import type { Account, Me } from './types';

export { ApiError, NetworkError, isApiError } from './client';
export type * from './types';

// エンドポイントごとの呼び出し。トークンは呼ぶ側(hooks)が渡す
export const api = {
  createAccount: () => request<Account>('/v1/accounts', { method: 'POST' }),
  redeemTransfer: (code: string) => request<Account>('/v1/transfers', { method: 'POST', body: { code } }),
  getMe: (token: string) => request<Me>('/v1/me', { token }),
  updateMe: (token: string, name: string) => request<Me>('/v1/me', { method: 'PATCH', token, body: { user: { name } } }),
};
