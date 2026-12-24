import type { FC } from 'react';

import type { FeedingResult } from '@/lib/api';

import { useAddFeeding, type AddFeedingChild } from './hooks';
import { AddFeedingPresenter } from './presenter';

type Props = {
  childOptions: AddFeedingChild[];
  initialChildIds: string[];
  now: Date;
  onCreated: (result: FeedingResult) => void;
  onClose: () => void;
};

// 記録を追加(下から出る画面)。開くたびに、呼ぶ側で key を変えて作り直す
export const AddFeeding: FC<Props> = ({ childOptions, initialChildIds, now, onCreated, onClose }) => (
  <AddFeedingPresenter {...useAddFeeding({ childOptions, initialChildIds, now, onCreated })} onClose={onClose} />
);
