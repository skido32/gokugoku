import type { FC } from 'react';

import { useStart } from './hooks';
import { StartPresenter } from './presenter';

export const Start: FC = () => <StartPresenter {...useStart()} />;
