import { contrastRatio } from '@/lib/contrast';

describe('contrastRatio', () => {
  it('白と黒は 21:1', () => {
    expect(contrastRatio('#FFFFFF', '#000000')).toBeCloseTo(21, 1);
  });

  it('同じ色は 1:1で、引数の順に依らない', () => {
    expect(contrastRatio('#A8475F', '#A8475F')).toBeCloseTo(1, 5);
    expect(contrastRatio('#4A3A35', '#FBF5EF')).toBeCloseTo(contrastRatio('#FBF5EF', '#4A3A35'), 5);
  });
});
