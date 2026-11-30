import type { FC } from 'react';

import { LoadError } from '@/components/LoadError';

import { useHome } from './hooks';
import { HomeLoading, HomePresenter } from './presenter';

export const Home: FC = () => {
  const { status, onRetry, ...props } = useHome();

  if (status === 'loading') return <HomeLoading />;
  if (status === 'error') return <LoadError onRetry={onRetry} />;
  return <HomePresenter {...(props as Required<typeof props>)} />;
};
