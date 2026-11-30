import type { FC } from 'react';

import { RecordedBarPresenter, type RecordedBarProps } from './presenter';

// 記録した直後の5秒間の表示。種類の変更(1タップ)と取り消し、重複の知らせ(F-FEED-10, F-FEED-11)
export const RecordedBar: FC<RecordedBarProps> = (props) => <RecordedBarPresenter {...props} />;
