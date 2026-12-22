import { request, requestIfChanged } from './client';
import type {
  Account,
  Child,
  ChildChanges,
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
  TransferCode,
} from './types';

export { ApiError, NetworkError, isApiError } from './client';
export type * from './types';

// エンドポイントごとの呼び出し。トークンは呼ぶ側(hooks)が渡す
export const api = {
  createAccount: () => request<Account>('/v1/accounts', { method: 'POST' }),
  redeemTransfer: (code: string) => request<Account>('/v1/transfers', { method: 'POST', body: { code } }),
  getMe: (token: string) => request<Me>('/v1/me', { token }),
  updateMe: (token: string, name: string) => request<Me>('/v1/me', { method: 'PATCH', token, body: { user: { name } } }),
  deleteAccount: (token: string) => request<void>('/v1/me', { method: 'DELETE', token }),
  issueTransferCode: (token: string) => request<TransferCode>('/v1/transfer_codes', { method: 'POST', token }),
  createFamily: (token: string, family: NewFamily) =>
    request<Family>('/v1/families', { method: 'POST', token, body: { family } }),
  issueInvitation: (token: string) => request<Invitation>('/v1/family/invitations', { method: 'POST', token }),
  // 招待コードは URL に入れず、本文で送る(サーバーのログに残さないため)
  previewInvitation: (token: string, code: string) =>
    request<InvitationPreview>('/v1/invitations/preview', { method: 'POST', token, body: { code } }),
  acceptInvitation: (token: string, code: string) =>
    request<Family>('/v1/invitations/accept', { method: 'POST', token, body: { code } }),
  getFamily: (token: string) => request<Family>('/v1/family', { token }),
  updateFamily: (token: string, name: string) => request<Family>('/v1/family', { method: 'PATCH', token, body: { family: { name } } }),
  // 自分の所属を消すと退出、他の人の所属を消すと外す(オーナーだけ。F-FAM-6)
  removeMembership: (token: string, membershipId: string) =>
    request<void>(`/v1/family/memberships/${membershipId}`, { method: 'DELETE', token }),
  getChildren: (token: string) => request<{ children: Child[] }>('/v1/children', { token }),
  createChild: (token: string, child: ChildChanges & { name: string }) =>
    request<Child>('/v1/children', { method: 'POST', token, body: { child } }),
  updateChild: (token: string, id: string, child: ChildChanges) =>
    request<Child>(`/v1/children/${id}`, { method: 'PATCH', token, body: { child } }),
  deleteChild: (token: string, id: string) => request<void>(`/v1/children/${id}`, { method: 'DELETE', token }),
  getDashboard: (token: string, etag: string | null) => requestIfChanged<Dashboard>('/v1/dashboard', { token, etag }),
  // 履歴(新しい順)。cursor は前のページの応答のまま渡す
  getFeedings: (token: string, cursor: string | null) =>
    request<{ feedings: Feeding[]; cursor: string | null }>(
      cursor ? `/v1/feedings?cursor=${encodeURIComponent(cursor)}` : '/v1/feedings',
      { token },
    ),
  createFeeding: (token: string, feeding: NewFeeding) =>
    request<FeedingResult>('/v1/feedings', { method: 'POST', token, body: feeding }),
  updateFeeding: (token: string, id: string, feeding: { kind?: FeedingKind; amount_ml?: number | null; fed_at?: string }) =>
    request<Feeding>(`/v1/feedings/${id}`, { method: 'PATCH', token, body: { feeding } }),
  deleteFeeding: (token: string, id: string) => request<void>(`/v1/feedings/${id}`, { method: 'DELETE', token }),
  undoOperation: (token: string, operationId: string) =>
    request<void>(`/v1/feedings/operations/${operationId}`, { method: 'DELETE', token }),
};
