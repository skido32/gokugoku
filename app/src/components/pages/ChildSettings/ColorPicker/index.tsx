import type { FC } from 'react';

import { ColorPickerPresenter, type ColorPickerProps } from './presenter';

// 子どもの色。ほかの子が使っている色は選べない
export const ColorPicker: FC<ColorPickerProps> = (props) => <ColorPickerPresenter {...props} />;
