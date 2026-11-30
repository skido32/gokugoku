import type { FC } from 'react';

import { RecentListPresenter, type RecentListProps } from './presenter';

// 直近24時間の記録(F-VIEW-3, F-VIEW-4)。送信中・未送信も、該当の行に小さく示す
export const RecentList: FC<RecentListProps> = (props) => <RecentListPresenter {...props} />;
