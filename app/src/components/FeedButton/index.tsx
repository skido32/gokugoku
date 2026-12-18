import type { FC } from 'react';

import { useFeedButton } from './hooks';
import { FeedButtonPresenter, type FeedButtonProps } from './presenter';

// 授乳を記録するボタン。押すと確認なしで記録し、3秒間「記録しました」になって押せなくなる(F-FEED-1, F-FEED-7)
export const FeedButton: FC<Omit<FeedButtonProps, keyof ReturnType<typeof useFeedButton>>> = (props) => {
  const press = useFeedButton();
  return <FeedButtonPresenter {...props} {...press} />;
};
