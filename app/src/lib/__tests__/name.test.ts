import { normalizeName, validateName } from '@/lib/name';

describe('呼び名', () => {
  it('前後の空白を除く', () => {
    expect(normalizeName('  ママ ')).toBe('ママ');
  });

  it('空や空白だけは blank', () => {
    expect(validateName('')).toBe('blank');
    expect(validateName('   ')).toBe('blank');
  });

  it('20文字までは受け付け、21文字は too_long', () => {
    expect(validateName('あ'.repeat(20))).toBeNull();
    expect(validateName('あ'.repeat(21))).toBe('too_long');
  });

  it('絵文字は1文字と数える(API と同じ)', () => {
    expect(validateName('👶'.repeat(20))).toBeNull();
  });
});
