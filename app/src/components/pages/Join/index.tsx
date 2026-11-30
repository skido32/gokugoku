import { router } from 'expo-router';
import type { FC } from 'react';

import { JoinPresenter } from './presenter';

export const Join: FC = () => <JoinPresenter onBack={() => router.back()} />;
