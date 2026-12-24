import type { FC } from 'react';

import { useSettingsFamilyName } from './hooks';
import { SettingsFamilyNamePresenter } from './presenter';

export const SettingsFamilyName: FC = () => <SettingsFamilyNamePresenter {...useSettingsFamilyName()} />;
