import type { FC } from 'react';

import { useSettingsName } from './hooks';
import { SettingsNamePresenter } from './presenter';

export const SettingsName: FC = () => <SettingsNamePresenter {...useSettingsName()} />;
