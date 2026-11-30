import type { FC } from 'react';

import { FeedButtonPresenter, type FeedButtonProps } from './presenter';

// 授乳を記録するボタン。押すと確認なしで記録し、3秒間「記録しました」になって押せなくなる(F-FEED-1, F-FEED-7)
export const FeedButton: FC<FeedButtonProps> = (props) => <FeedButtonPresenter {...props} />;
