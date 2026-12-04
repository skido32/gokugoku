import type { FC } from 'react';

import { BottlePresenter, type BottleProps } from './presenter';

// 哺乳瓶のアイコン(授乳ボタンの既定のアイコン)
export const Bottle: FC<BottleProps> = (props) => <BottlePresenter {...props} />;
