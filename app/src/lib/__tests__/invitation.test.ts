import { formatCode, formatExpiry, invitationLink, invitationShare } from '@/lib/invitation';

describe('招待', () => {
  it('コードを4文字ずつ区切って見せる', () => {
    expect(formatCode('ABCDEFGH')).toBe('ABCD-EFGH');
  });

  it('招待リンクは、Web の受け口の住所で作る', () => {
    expect(invitationLink('ABCDEFGH')).toBe('https://gokugoku.skido.dev/invite/ABCDEFGH');
  });

  it('iOS では、リンクを url で渡し、文面には区切ったコードを入れる', () => {
    const { message, url } = invitationShare('ABCDEFGH', 'ios');

    expect(url).toBe('https://gokugoku.skido.dev/invite/ABCDEFGH');
    expect(message).toContain('ABCD-EFGH(7日間有効)');
    // url と二重にならないよう、文面にはリンクを入れない
    expect(message).not.toContain('https://');
  });

  it('Android では、リンクを文面の最後に入れる', () => {
    const { message, url } = invitationShare('ABCDEFGH', 'android');

    expect(url).toBeUndefined();
    expect(message).toContain('ABCD-EFGH(7日間有効)');
    expect(message.endsWith('\nhttps://gokugoku.skido.dev/invite/ABCDEFGH')).toBe(true);
  });

  it('有効期限は、端末の時刻の月日で出す', () => {
    expect(formatExpiry(new Date(2026, 11, 7, 23, 0).toISOString())).toBe('12月7日');
  });
});
