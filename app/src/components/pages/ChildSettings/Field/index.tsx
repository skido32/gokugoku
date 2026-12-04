import type { FC } from 'react';

import { FieldPresenter, type FieldProps } from './presenter';

// 入力の見出しと説明
export const Field: FC<FieldProps> = (props) => <FieldPresenter {...props} />;
