import type { FC } from 'react';

import { PositionPickerPresenter, type PositionPickerProps } from './presenter';

// ホームでの並び順(0 始まりで受け取り、1 始まりで出す)
export const PositionPicker: FC<PositionPickerProps> = (props) => <PositionPickerPresenter {...props} />;
