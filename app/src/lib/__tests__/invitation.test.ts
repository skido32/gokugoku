import { formatCode, formatExpiry, invitationLink, invitationMessage } from '@/lib/invitation';

describe('招待', () => {
  it('コードを4文字ずつ区切って見せる', () => {
    expect(formatCode('ABCDEFGH')).toBe('ABCD-EFGH');
  });

  it('Web の場所が決まっていれば、リンクを作る', () => {
    expect(invitationLink('ABCDEFGH', 'https://example.com/')).toBe('https://example.com/invite/ABCDEFGH');
    expect(invitationLink('ABCDEFGH', '')).toBeNull();
  });

  it('文面には、区切ったコードと(あれば)リンクを入れる', () => {
    expect(invitationMessage('ABCDEFGH', null)).toContain('招待コード: ABCD-EFGH');
    expect(invitationMessage('ABCDEFGH', null)).not.toContain('http');
    expect(invitationMessage('ABCDEFGH', 'https://example.com/invite/ABCDEFGH')).toMatch(/https:\/\/example\.com\/invite\/ABCDEFGH$/);
  });

  it('有効期限は、端末の時刻の月日で出す', () => {
    expect(formatExpiry(new Date(2026, 11, 7, 23, 0).toISOString())).toBe('12月7日');
  });
});
