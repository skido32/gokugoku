import { redirectSystemPath } from '@/app/+native-intent';
import { inviteCodeFromUrl, pendingInvite } from '@/lib/invite-link';

afterEach(() => {
  pendingInvite.take();
});

describe('招待リンク', () => {
  it('Web のリンクと、アプリのスキームのリンクから、コードを取り出す', () => {
    expect(inviteCodeFromUrl('https://gokugoku.skido.dev/invite/K7QM4XPA')).toBe('K7QM4XPA');
    expect(inviteCodeFromUrl('gokugoku://invite/k7qm4xpa')).toBe('K7QM4XPA');
    expect(inviteCodeFromUrl('/invite/K7QM4XPA?from=line')).toBe('K7QM4XPA');
  });

  it('コードの形に合わなければ、取り出さない', () => {
    expect(inviteCodeFromUrl('https://gokugoku.skido.dev/invite/SHORT')).toBeNull();
    expect(inviteCodeFromUrl('https://gokugoku.skido.dev/invite/K7QM4XP0')).toBeNull(); // 0 は使わない
    expect(inviteCodeFromUrl('https://gokugoku.skido.dev/support')).toBeNull();
  });

  it('預かったコードは、1回使うと消える', () => {
    pendingInvite.set('K7QM4XPA');

    expect(pendingInvite.take()).toBe('K7QM4XPA');
    expect(pendingInvite.take()).toBeNull();
  });
});

describe('アプリの外から開かれた URL', () => {
  it('招待リンクで起動したら、コードを預けて最初の画面を開く', () => {
    expect(redirectSystemPath({ path: 'https://gokugoku.skido.dev/invite/K7QM4XPA', initial: true })).toBe('/');
    expect(pendingInvite.get()).toBe('K7QM4XPA');
  });

  it('起動中に招待リンクを開いたら、コードを預けて今の画面のまま', () => {
    expect(redirectSystemPath({ path: 'gokugoku://invite/K7QM4XPA', initial: false })).toBeNull();
    expect(pendingInvite.get()).toBe('K7QM4XPA');
  });

  it('形の合わないコードのリンクは、何も預けずに最初の画面を開く', () => {
    expect(redirectSystemPath({ path: 'https://gokugoku.skido.dev/invite/xyz', initial: true })).toBe('/');
    expect(pendingInvite.get()).toBeNull();
  });

  it('招待リンクでなければ、そのまま通す', () => {
    expect(redirectSystemPath({ path: '/history', initial: true })).toBe('/history');
  });
});
