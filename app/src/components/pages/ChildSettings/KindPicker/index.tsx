import type { FC } from 'react';

import { KindPickerPresenter, type KindPickerProps } from './presenter';

// いつもの種類(授乳ボタンで記録する種類)
export const KindPicker: FC<KindPickerProps> = (props) => <KindPickerPresenter {...props} />;
