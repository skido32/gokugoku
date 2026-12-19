import { act, renderHook } from '@testing-library/react-native';

import { clamp, dateText, timeText, useDateTimeField } from '@/components/DateTimeField/hooks';

// 端末のタイムゾーンで作る(欄の表示は端末の時刻で出すため)
const at = (year: number, month: number, day: number, hour = 0, minute = 0) => new Date(year, month - 1, day, hour, minute);

const range = { minimumDate: at(2026, 9, 20), maximumDate: at(2026, 12, 19, 9, 57) };

describe('欄の表示', () => {
  it('日付と時刻は「12月19日(土)」と「9:57」。年は出さない', () => {
    expect(dateText(at(2026, 12, 19, 9, 57), 'datetime')).toBe('12月19日(土)');
    expect(timeText(at(2026, 12, 19, 9, 5))).toBe('9:05');
  });

  it('日付だけ(生年月日)は、年を出す', () => {
    expect(dateText(at(2024, 5, 1), 'date')).toBe('2024年5月1日');
  });

  it('範囲の外は、端に寄せる', () => {
    expect(clamp(at(2026, 12, 20), range.minimumDate, range.maximumDate)).toEqual(range.maximumDate);
    expect(clamp(at(2026, 1, 1), range.minimumDate, range.maximumDate)).toEqual(range.minimumDate);
  });
});

describe('useDateTimeField(iOS)', () => {
  async function render(value = at(2026, 12, 18, 21, 30)) {
    const onChange = jest.fn();
    const hook = await renderHook(() => useDateTimeField({ value, ...range, mode: 'datetime', onChange }));
    return { ...hook, onChange };
  }

  it('押すと、今の値で選ぶ画面を開く', async () => {
    const { result } = await render();
    expect(result.current.sheet.visible).toBe(false);

    await act(async () => result.current.open());

    expect(result.current.sheet.visible).toBe(true);
    expect(result.current.sheet.draft).toEqual(at(2026, 12, 18, 21, 30));
  });

  it('回している間は反映せず、[完了] で反映して閉じる', async () => {
    const { result, onChange } = await render();
    await act(async () => result.current.open());

    await act(async () => result.current.sheet.onChangeDraft(at(2026, 12, 18, 20, 0)));
    expect(onChange).not.toHaveBeenCalled();

    await act(async () => result.current.sheet.onDone());
    expect(onChange).toHaveBeenCalledWith(at(2026, 12, 18, 20, 0));
    expect(result.current.sheet.visible).toBe(false);
  });

  it('[キャンセル] では反映しない', async () => {
    const { result, onChange } = await render();
    await act(async () => result.current.open());
    await act(async () => result.current.sheet.onChangeDraft(at(2026, 12, 18, 20, 0)));

    await act(async () => result.current.sheet.onCancel());

    expect(onChange).not.toHaveBeenCalled();
    expect(result.current.sheet.visible).toBe(false);
  });
});
