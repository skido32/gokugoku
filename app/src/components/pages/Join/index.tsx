import { useLocalSearchParams } from 'expo-router';
import type { FC } from 'react';

import { useJoin } from './hooks';
import { JoinPresenter } from './presenter';

// 招待リンクから開いたときは、コードが入った状態で始める(?code=)
export const Join: FC = () => {
  const { code } = useLocalSearchParams<{ code?: string }>();
  return <JoinPresenter {...useJoin(code)} />;
};
