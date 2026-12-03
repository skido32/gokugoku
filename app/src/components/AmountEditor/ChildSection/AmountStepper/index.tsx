import type { FC } from 'react';

import { AmountStepperPresenter, type AmountStepperProps } from './presenter';

// 量の入力と、10ml ずつ増やす・減らすボタン(長押しで続けて変える)
export const AmountStepper: FC<AmountStepperProps> = (props) => <AmountStepperPresenter {...props} />;
