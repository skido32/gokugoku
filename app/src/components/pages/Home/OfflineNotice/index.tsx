import type { FC } from 'react';

import { OfflineNoticePresenter, type OfflineNoticeProps } from './presenter';

// 通信できない間の知らせ(design.md 4.9)
export const OfflineNotice: FC<OfflineNoticeProps> = (props) => <OfflineNoticePresenter {...props} />;
