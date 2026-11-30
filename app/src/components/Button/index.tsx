import type { FC } from 'react';

import { ButtonPresenter, type ButtonProps } from './presenter';

// 主なボタン(次へ、参加する など)。高さ 60、押している間は沈む
export const Button: FC<ButtonProps> = (props) => <ButtonPresenter {...props} />;
