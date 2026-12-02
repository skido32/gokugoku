import type { FC } from 'react';

import { DateTimeFieldPresenter, type DateTimeFieldProps } from './presenter';

// 日付と時刻を選ぶ欄(授乳の時刻を直す・後追いで記録する)、日付だけを選ぶ欄(生年月日)。範囲の外は選べない
export const DateTimeField: FC<DateTimeFieldProps> = (props) => <DateTimeFieldPresenter {...props} />;
