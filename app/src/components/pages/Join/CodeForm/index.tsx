import type { FC } from 'react';

import { CodeFormPresenter, type CodeFormProps } from './presenter';

// 招待コードの入力
export const CodeForm: FC<CodeFormProps> = (props) => <CodeFormPresenter {...props} />;

export type { CodeFormProps } from './presenter';
