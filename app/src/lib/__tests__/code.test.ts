import { normalizeCode } from '@/lib/code';

describe('normalizeCode', () => {
  it('大文字にし、区切りや空白を除く', () => {
    expect(normalizeCode('k7mq-4x 2z', 8)).toBe('K7MQ4X2Z');
  });

  it('長さで切る', () => {
    expect(normalizeCode('ABCD-EFGH-JKLM-NPQR', 12)).toBe('ABCDEFGHJKLM');
  });
});
