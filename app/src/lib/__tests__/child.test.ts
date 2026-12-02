import { firstFreeColor, fromBirthday, toBirthday } from '@/lib/child';

describe('firstFreeColor', () => {
  it('使われていない最初の色を返す', () => {
    expect(firstFreeColor(['blue', 'pink'])).toBe('green');
  });
});

describe('生年月日', () => {
  it('端末の暦の日付で、API の形と相互に変換する', () => {
    expect(toBirthday(new Date(2026, 9, 1, 23, 59))).toBe('2026-10-01');
    const date = fromBirthday('2026-01-09');
    expect([date.getFullYear(), date.getMonth(), date.getDate(), date.getHours()]).toEqual([2026, 0, 9, 0]);
  });
});
