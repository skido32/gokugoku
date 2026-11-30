import type { FC } from 'react';

import { ChildCardPresenter, type ChildCardProps } from './presenter';

// 子どもごとの、前回からの経過時間(F-VIEW-1, F-VIEW-6)
export const ChildCard: FC<ChildCardProps> = (props) => <ChildCardPresenter {...props} />;
