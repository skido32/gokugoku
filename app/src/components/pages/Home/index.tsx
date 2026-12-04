import type { FC } from 'react';

import { HeaderWave } from '@/components/HeaderWave';
import { LoadError } from '@/components/LoadError';
import { LoadingScreen } from '@/components/LoadingScreen';
import { MascotMark } from '@/components/MascotMark';

import { useHome } from './hooks';
import { HomePresenter } from './presenter';

export const Home: FC = () => {
  const { status, onRetry, ...props } = useHome();

  if (status === 'loading') return <LoadingScreen title="ゴクゴク" titleIcon={<MascotMark />} background={<HeaderWave />} />;
  if (status === 'error') return <LoadError onRetry={onRetry} />;
  return <HomePresenter {...(props as Required<typeof props>)} />;
};
