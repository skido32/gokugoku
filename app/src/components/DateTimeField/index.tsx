import type { FC } from 'react';

import { useDateTimeField, type DateTimeMode } from './hooks';
import { DateTimeFieldPresenter } from './presenter';

export type DateTimeFieldProps = {
  label: string;
  value: Date;
  minimumDate: Date;
  maximumDate: Date;
  mode?: DateTimeMode; // date は日付だけ(生年月日)
  hint?: string; // 欄の下の補足(選べる範囲など)
  onChange: (value: Date) => void;
};

// 日付と時刻を選ぶ欄(授乳の時刻を直す・後追いで記録する)、日付だけを選ぶ欄(生年月日)。範囲の外は選べない
export const DateTimeField: FC<DateTimeFieldProps> = ({ label, value, minimumDate, maximumDate, mode = 'datetime', hint, onChange }) => {
  const field = useDateTimeField({ value, minimumDate, maximumDate, mode, onChange });
  return <DateTimeFieldPresenter label={label} hint={hint} mode={mode} minimumDate={minimumDate} maximumDate={maximumDate} {...field} />;
};
