import type { FC } from 'react';

import { TextFieldPresenter, type TextFieldProps } from './presenter';

// 見出しつきの1行の入力欄。下に説明か誤りを出す
export const TextField: FC<TextFieldProps> = (props) => <TextFieldPresenter {...props} />;
