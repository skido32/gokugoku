import type { FC } from 'react';

import { useCreateFamily } from './hooks';
import { CreateFamilyPresenter } from './presenter';

export const CreateFamily: FC = () => <CreateFamilyPresenter {...useCreateFamily()} />;
