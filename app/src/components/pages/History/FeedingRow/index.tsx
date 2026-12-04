import type { FC } from 'react';

import { FeedingRowPresenter, type FeedingRowProps } from './presenter';

// 履歴の1行(1回の操作)。押すと、種類・量・時刻を直す入力を開く
export const FeedingRow: FC<FeedingRowProps> = (props) => <FeedingRowPresenter {...props} />;
