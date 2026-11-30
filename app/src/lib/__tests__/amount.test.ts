import { clampAmount, frequentChoices, initialAmount, parseAmount, stepAmount } from '@/lib/amount';

describe('量の入力', () => {
  it('±は 10ml ずつ、0〜500 の範囲で止める。空のときの＋は 10ml', () => {
    expect(stepAmount(120, 1)).toBe(130);
    expect(stepAmount(120, -1)).toBe(110);
    expect(stepAmount(495, 1)).toBe(500);
    expect(stepAmount(5, -1)).toBe(0);
    expect(stepAmount(null, 1)).toBe(10);
    expect(stepAmount(null, -1)).toBeNull();
  });

  it('テンキーの入力は、数字だけを取り、上限で止める', () => {
    expect(parseAmount('125')).toBe(125);
    expect(parseAmount('12a5')).toBe(125);
    expect(parseAmount('900')).toBe(500);
    expect(parseAmount('')).toBeNull();
    expect(clampAmount(-3)).toBe(0);
  });

  it('よく使う量が5つに満たなければ、20/40/60/80/100 から重ならないもので補い、小さい順に並べる', () => {
    expect(frequentChoices({ last_ml: 140, frequent_ml: [120, 140] })).toEqual([20, 40, 60, 120, 140]);
    expect(frequentChoices({ last_ml: 40, frequent_ml: [40] })).toEqual([20, 40, 60, 80, 100]);
    expect(frequentChoices(undefined)).toEqual([20, 40, 60, 80, 100]);
    expect(frequentChoices({ last_ml: 160, frequent_ml: [100, 120, 140, 150, 160] })).toEqual([100, 120, 140, 150, 160]);
  });

  it('最初の値は、同じ種類の前回の量。母乳は量を持たない', () => {
    const suggestions = { formula: { last_ml: 120, frequent_ml: [120] }, mixed: { last_ml: null, frequent_ml: [] } };
    expect(initialAmount('formula', suggestions)).toBe(120);
    expect(initialAmount('mixed', suggestions)).toBeNull();
    expect(initialAmount('breast', suggestions)).toBeNull();
  });
});
