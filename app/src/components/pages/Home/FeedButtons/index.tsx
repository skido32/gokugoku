import type { FC } from 'react';

import { FeedButtonsPresenter, type FeedButtonsProps } from './presenter';

// 画面の下の授乳ボタン。1〜2人は名前入りの大きなボタン、3〜4人は子ごとの行。2人以上なら「全員」ボタンも出す
export const FeedButtons: FC<FeedButtonsProps> = (props) => <FeedButtonsPresenter {...props} />;
