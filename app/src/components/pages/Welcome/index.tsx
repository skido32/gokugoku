import { Redirect, useLocalSearchParams } from 'expo-router';
import type { FC } from 'react';

import { useResumeOnboarding, useWelcome } from './hooks';
import { WelcomePresenter } from './presenter';

export const Welcome: FC = () => {
  const { edit } = useLocalSearchParams<{ edit?: string }>();
  const resume = useResumeOnboarding(edit === '1');
  const { setName, ...props } = useWelcome();

  if (resume) return <Redirect href="/start" />;

  return <WelcomePresenter {...props} onChangeName={setName} />;
};
