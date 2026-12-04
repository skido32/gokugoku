import type { FC } from 'react';

import { ChildFilterPresenter, type ChildFilterProps } from './presenter';

// 履歴を子どもで絞り込む(「すべて」と、子どもごと)
export const ChildFilter: FC<ChildFilterProps> = (props) => <ChildFilterPresenter {...props} />;
