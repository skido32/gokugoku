import { act, renderHook } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Alert } from 'react-native';

import { useInviteLink } from '@/hooks/use-invite-link';
import type { SessionStatus } from '@/hooks/use-session';
import type { Me } from '@/lib/api';
import { pendingInvite } from '@/lib/invite-link';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const NAMED: Me = { user: { id: 'u1', name: 'ママ' }, family: null } as Me;
const UNNAMED: Me = { user: { id: 'u1', name: null }, family: null } as Me;
const IN_FAMILY: Me = { user: { id: 'u1', name: 'ママ' }, family: { id: 'f1', name: '山田家' } } as Me;

beforeEach(() => jest.clearAllMocks());
afterEach(() => {
  pendingInvite.take();
});

async function renderInviteLink(status: SessionStatus, me: Me | null) {
  return renderHook((props: { status: SessionStatus; me: Me | null }) => useInviteLink(props.status, props.me), { initialProps: { status, me } });
}

describe('useInviteLink', () => {
  it('呼び名があり、家族がなければ、参加の確認へ進み、コードを捨てる', async () => {
    pendingInvite.set('K7QM4XPA');
    await renderInviteLink('onboarding', NAMED);

    expect(router.push).toHaveBeenCalledWith({ pathname: '/join', params: { code: 'K7QM4XPA' } });
    expect(pendingInvite.get()).toBeNull();
  });

  it('まだ呼び名がなければ待ち、呼び名を入れたら進む', async () => {
    pendingInvite.set('K7QM4XPA');
    const { rerender } = await renderInviteLink('signed-out', null);
    await rerender({ status: 'onboarding', me: UNNAMED });
    expect(router.push).not.toHaveBeenCalled();

    await rerender({ status: 'onboarding', me: NAMED });

    expect(router.push).toHaveBeenCalledWith({ pathname: '/join', params: { code: 'K7QM4XPA' } });
  });

  it('起動中にリンクを開いても、参加の確認へ進む', async () => {
    await renderInviteLink('onboarding', NAMED);

    await act(() => pendingInvite.set('K7QM4XPA'));

    expect(router.push).toHaveBeenCalledWith({ pathname: '/join', params: { code: 'K7QM4XPA' } });
  });

  it('家族に入っていれば、家族は移さず、すでに入っていることを知らせる', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    pendingInvite.set('K7QM4XPA');
    await renderInviteLink('ready', IN_FAMILY);

    expect(router.push).not.toHaveBeenCalled();
    expect(alert).toHaveBeenCalledWith('すでに家族に入っています', expect.stringContaining('「山田家」'));
    expect(pendingInvite.get()).toBeNull();
  });

  it('画面を出す前は、何もしない', async () => {
    pendingInvite.set('K7QM4XPA');
    await renderInviteLink('loading', IN_FAMILY);

    expect(router.push).not.toHaveBeenCalled();
    expect(pendingInvite.get()).toBe('K7QM4XPA');
  });
});
