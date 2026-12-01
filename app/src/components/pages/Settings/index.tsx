import type { FC } from 'react';

import { LoadError } from '@/components/LoadError';

import { useSettings } from './hooks';
import { SettingsLoading, SettingsPresenter } from './presenter';

export const Settings: FC = () => {
  const { status, onRetry, ...props } = useSettings();

  if (status === 'loading') return <SettingsLoading />;
  if (status === 'error') return <LoadError onRetry={onRetry} />;
  return <SettingsPresenter {...props} />;
};
