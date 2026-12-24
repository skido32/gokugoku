import { firstFreeColor } from '@/lib/child';

describe('firstFreeColor', () => {
  it('使われていない最初の色を返す', () => {
    expect(firstFreeColor(['blue', 'pink'])).toBe('green');
  });
});
