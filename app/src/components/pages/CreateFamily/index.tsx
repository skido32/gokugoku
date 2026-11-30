import { router } from 'expo-router';
import type { FC } from 'react';

import { CreateFamilyPresenter } from './presenter';

export const CreateFamily: FC = () => <CreateFamilyPresenter onBack={() => router.back()} />;
