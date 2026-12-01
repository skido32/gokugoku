import type { FC } from 'react';

import { SwitchRowPresenter, type SwitchRowProps } from './presenter';

// オン・オフを切り替える行(この端末の設定)
export const SwitchRow: FC<SwitchRowProps> = (props) => <SwitchRowPresenter {...props} />;
