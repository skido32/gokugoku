import { request, requestIfChanged } from './client';
import type {
  Account,
  Dashboard,
  Family,
  Feeding,
  FeedingKind,
  FeedingResult,
  Invitation,
  InvitationPreview,
  Me,
  NewFamily,
  NewFeeding,
} from './types';

export { ApiError, NetworkError, isApiError } from './client';
export type * from './types';

// エンドポイントごとの呼び出し。トークンは呼ぶ側(hooks)が渡す
export const api = {
  createAccount: () => request<Account>('/v1/accounts', { method: 'POST' }),
  redeemTransfer: (code: string) => request<Account>('/v1/transfers', { method: 'POST', body: { code } }),
  getMe: (token: string) => request<Me>('/v1/me', { token }),
  updateMe: (token: string, name: string) => request<Me>('/v1/me', { method: 'PATCH', token, body: { user: { name } } }),
  createFamily: (token: string, family: NewFamily) =>
    request<Family>('/v1/families', { method: 'POST', token, body: { family } }),
  issueInvitation: (token: string) => request<Invitation>('/v1/family/invitations', { method: 'POST', token }),
  // 招待コードは URL に入れず、本文で送る(サーバーのログに残さないため)
  previewInvitation: (token: string, code: string) =>
    request<InvitationPreview>('/v1/invitations/preview', { method: 'POST', token, body: { code } }),
  acceptInvitation: (token: string, code: string) =>
    request<Family>('/v1/invitations/accept', { method: 'POST', token, body: { code } }),
  getDashboard: (token: string, etag: string | null) => requestIfChanged<Dashboard>('/v1/dashboard', { token, etag }),
  createFeeding: (token: string, feeding: NewFeeding) =>
    request<FeedingResult>('/v1/feedings', { method: 'POST', token, body: feeding }),
  updateFeeding: (token: string, id: string, feeding: { kind?: FeedingKind; amount_ml?: number | null }) =>
    request<Feeding>(`/v1/feedings/${id}`, { method: 'PATCH', token, body: { feeding } }),
  undoOperation: (token: string, operationId: string) =>
    request<void>(`/v1/feedings/operations/${operationId}`, { method: 'DELETE', token }),
};
