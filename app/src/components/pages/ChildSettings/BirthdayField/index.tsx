import type { FC } from 'react';

import { BirthdayFieldPresenter, type BirthdayFieldProps } from './presenter';

// 生年月日(任意)。入れていなければ「入れる」、入れていれば日付と「消す」を出す
export const BirthdayField: FC<BirthdayFieldProps> = (props) => <BirthdayFieldPresenter {...props} />;
