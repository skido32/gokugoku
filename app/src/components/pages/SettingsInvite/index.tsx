import type { FC } from 'react';

import { useSettingsInvite } from './hooks';
import { SettingsInvitePresenter } from './presenter';

export const SettingsInvite: FC = () => <SettingsInvitePresenter {...useSettingsInvite()} />;
