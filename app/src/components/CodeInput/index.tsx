import type { FC } from 'react';

import { CodeInputPresenter, type CodeInputProps } from './presenter';

// 招待コード(8文字)・引き継ぎコード(12文字)の入力。4文字ずつ区切って見せる
export const CodeInput: FC<CodeInputProps> = (props) => <CodeInputPresenter {...props} />;
