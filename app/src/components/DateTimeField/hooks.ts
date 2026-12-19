import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Platform } from 'react-native';

export type DateTimeMode = 'datetime' | 'date';

type Options = {
  value: Date;
  minimumDate: Date;
  maximumDate: Date;
  mode: DateTimeMode;
  onChange: (value: Date) => void;
};

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];

// 欄に出す日付。日付と時刻なら「12月19日(金)」、日付だけ(生年月日)なら「2024年5月1日」
export function dateText(value: Date, mode: DateTimeMode): string {
  const monthDay = `${value.getMonth() + 1}月${value.getDate()}日`;
  return mode === 'date' ? `${value.getFullYear()}年${monthDay}` : `${monthDay}(${WEEKDAYS[value.getDay()]})`;
}

// 欄に出す時刻(「9:57」)
export function timeText(value: Date): string {
  return `${value.getHours()}:${String(value.getMinutes()).padStart(2, '0')}`;
}

// 範囲の外は、端に寄せる(Android の時刻のダイアログは、範囲を守らないため)
export function clamp(value: Date, minimumDate: Date, maximumDate: Date): Date {
  return new Date(Math.min(maximumDate.getTime(), Math.max(minimumDate.getTime(), value.getTime())));
}

// 押したら選ぶ画面を出す(design.md 5.3)。iOS は下から出る画面で回して選び、[完了] で確定する。
// Android は、日付と時刻のダイアログを続けて出す(日付を選んだ時点で反映する)
export function useDateTimeField({ value, minimumDate, maximumDate, mode, onChange }: Options) {
  const [visible, setVisible] = useState(false);
  const [draft, setDraft] = useState(value);

  const commit = (next: Date) => onChange(clamp(next, minimumDate, maximumDate));

  const openAndroid = () =>
    DateTimePickerAndroid.open({
      value,
      mode: 'date',
      minimumDate,
      maximumDate,
      onValueChange: (_event, date) => {
        commit(date);
        if (mode === 'date') return;
        DateTimePickerAndroid.open({ value: date, mode: 'time', is24Hour: true, onValueChange: (_e, time) => commit(time) });
      },
    });

  const open = () => {
    if (Platform.OS === 'android') return openAndroid();
    setDraft(value);
    setVisible(true);
  };

  const done = () => {
    commit(draft);
    setVisible(false);
  };

  return {
    date: dateText(value, mode),
    time: mode === 'date' ? null : timeText(value),
    open,
    sheet: { visible, draft, onChangeDraft: setDraft, onDone: done, onCancel: () => setVisible(false) },
  };
}
