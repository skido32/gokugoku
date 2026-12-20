import { isNight, nextSwitch } from '@/lib/night';

const at = (hour: number, minute = 0, day = 19) => new Date(2026, 11, day, hour, minute);

describe('isNight', () => {
  it('19時から、翌朝6時の前までが夜', () => {
    expect(isNight(at(18, 59))).toBe(false);
    expect(isNight(at(19, 0))).toBe(true);
    expect(isNight(at(0, 0))).toBe(true);
    expect(isNight(at(5, 59))).toBe(true);
    expect(isNight(at(6, 0))).toBe(false);
  });
});

describe('nextSwitch', () => {
  it('昼なら当日の19時、夜なら次の6時', () => {
    expect(nextSwitch(at(12, 30))).toEqual(at(19, 0));
    expect(nextSwitch(at(3, 15))).toEqual(at(6, 0));
    expect(nextSwitch(at(21, 45))).toEqual(at(6, 0, 20));
  });

  it('ちょうど切り替わる時刻なら、その次', () => {
    expect(nextSwitch(at(6, 0))).toEqual(at(19, 0));
    expect(nextSwitch(at(19, 0))).toEqual(at(6, 0, 20));
  });
});
