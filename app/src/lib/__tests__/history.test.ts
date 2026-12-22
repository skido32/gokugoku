import { dayKey, dayLabel, groupHistory, timeLabel } from '@/lib/history';
import { feeding } from '@/test/fixtures';

const TOKYO = 'Asia/Tokyo';

describe('dayKey / timeLabel', () => {
  it('家族のタイムゾーンで、日付と時刻を決める(UTC の 15時は、日本の翌日0時)', () => {
    expect(dayKey('2026-11-30T14:59:00Z', TOKYO)).toBe('2026-11-30');
    expect(dayKey('2026-11-30T15:00:00Z', TOKYO)).toBe('2026-12-01');
    expect(timeLabel('2026-11-30T15:05:00Z', TOKYO)).toBe('0:05');
    expect(timeLabel('2026-11-30T03:30:00Z', TOKYO)).toBe('12:30');
    expect(dayKey('2026-11-30T15:00:00Z', 'America/New_York')).toBe('2026-11-30');
  });
});

describe('dayLabel', () => {
  const now = new Date('2026-12-01T03:00:00Z'); // 日本の 12月1日 12時

  it('今日・昨日、それより前は曜日つきの日付', () => {
    expect(dayLabel('2026-12-01', now, TOKYO)).toBe('今日');
    expect(dayLabel('2026-11-30', now, TOKYO)).toBe('昨日');
    expect(dayLabel('2026-11-29', now, TOKYO)).toBe('11月29日(日)');
  });

  it('去年より前の日には、年を添える', () => {
    expect(dayLabel('2025-12-31', now, TOKYO)).toBe('2025年12月31日(水)');
  });
});

describe('groupHistory', () => {
  it('「全員」の記録を1行にまとめ、日付ごとに区切る', () => {
    const sections = groupHistory(
      [
        feeding({ id: 'a1', child_id: 'c1', fed_at: '2026-11-30T16:00:00Z', operation_id: 'op1' }),
        feeding({ id: 'a2', child_id: 'c2', fed_at: '2026-11-30T16:00:00Z', operation_id: 'op1' }),
        feeding({ id: 'b1', child_id: 'c1', fed_at: '2026-11-30T14:00:00Z', operation_id: 'op2' }),
      ],
      TOKYO,
    );

    expect(sections.map((section) => [section.key, section.rows.map((row) => [row.operationId, row.feedings.length])])).toEqual([
      ['2026-12-01', [['op1', 2]]],
      ['2026-11-30', [['op2', 1]]],
    ]);
  });
});
