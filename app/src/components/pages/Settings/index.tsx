import type { FC } from 'react';

import { LoadError } from '@/components/LoadError';
import { LoadingScreen } from '@/components/LoadingScreen';

import { useSettings } from './hooks';
import { SettingsPresenter } from './presenter';

export const Settings: FC = () => {
  const { status, onRetry, ...props } = useSettings();

  if (status === 'loading') return <LoadingScreen title="設定" />;
  if (status === 'error') return <LoadError onRetry={onRetry} />;
  return <SettingsPresenter {...props} />;
};
