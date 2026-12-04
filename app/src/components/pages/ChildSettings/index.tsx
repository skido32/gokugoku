import { useLocalSearchParams } from 'expo-router';
import type { FC } from 'react';

import { LoadError } from '@/components/LoadError';
import { LoadingScreen } from '@/components/LoadingScreen';

import { useChildSettings } from './hooks';
import { ChildSettingsPresenter } from './presenter';

// 子どもの追加(settings/child/new)・変更(settings/child/[id])
export const ChildSettings: FC = () => {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { status, onRetry, ...props } = useChildSettings(id ?? null);

  if (status === 'error') return <LoadError onRetry={onRetry} />;
  if (status !== 'ready') return <LoadingScreen />;
  return <ChildSettingsPresenter {...props} />;
};
