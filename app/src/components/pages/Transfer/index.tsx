import type { FC } from 'react';

import { useTransfer } from './hooks';
import { TransferPresenter } from './presenter';

export const Transfer: FC = () => <TransferPresenter {...useTransfer()} />;
