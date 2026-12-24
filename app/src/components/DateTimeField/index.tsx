import type { FC } from 'react';

import { useDateTimeField } from './hooks';
import { DateTimeFieldPresenter } from './presenter';

export type DateTimeFieldProps = {
  label: string;
  value: Date;
  minimumDate: Date;
  maximumDate: Date;
  hint?: string; // 欄の下の補足(選べる範囲など)
  onChange: (value: Date) => void;
};

// 日付と時刻を選ぶ欄(授乳の時刻を直す・後追いで記録する)。範囲の外は選べない
export const DateTimeField: FC<DateTimeFieldProps> = ({ label, value, minimumDate, maximumDate, hint, onChange }) => {
  const field = useDateTimeField({ value, minimumDate, maximumDate, onChange });
  return <DateTimeFieldPresenter label={label} hint={hint} minimumDate={minimumDate} maximumDate={maximumDate} {...field} />;
};
