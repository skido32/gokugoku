import { formatCode, formatExpiry, invitationLink, invitationMessage } from '@/lib/invitation';

describe('招待', () => {
  it('コードを4文字ずつ区切って見せる', () => {
    expect(formatCode('ABCDEFGH')).toBe('ABCD-EFGH');
  });

  it('招待リンクは、Web の受け口の住所で作る', () => {
    expect(invitationLink('ABCDEFGH')).toBe('https://gokugoku.skido.dev/invite/ABCDEFGH');
  });

  it('文面には、先にリンクを入れ、開けないときのために区切ったコードを添える', () => {
    const message = invitationMessage('ABCDEFGH');

    expect(message).toContain('https://gokugoku.skido.dev/invite/ABCDEFGH');
    expect(message).toContain('ABCD-EFGH(7日間有効)');
    expect(message.indexOf('https://')).toBeLessThan(message.indexOf('ABCD-EFGH'));
  });

  it('有効期限は、端末の時刻の月日で出す', () => {
    expect(formatExpiry(new Date(2026, 11, 7, 23, 0).toISOString())).toBe('12月7日');
  });
});
