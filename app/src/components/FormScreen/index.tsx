import type { FC } from 'react';

import { FormScreenPresenter, type FormScreenProps } from './presenter';

// 入力のある画面の外枠。キーボードが出ても、下のボタンが隠れないようにする
export const FormScreen: FC<FormScreenProps> = (props) => <FormScreenPresenter {...props} />;
