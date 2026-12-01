import type { FC } from 'react';

import { useSettingsTransfer } from './hooks';
import { SettingsTransferPresenter } from './presenter';

export const SettingsTransfer: FC = () => <SettingsTransferPresenter {...useSettingsTransfer()} />;
