import type { FC } from 'react';

import { AmountChoicesPresenter, type AmountChoicesProps } from './presenter';

// よく使う量。押すと、その量を入れる
export const AmountChoices: FC<AmountChoicesProps> = (props) => <AmountChoicesPresenter {...props} />;
