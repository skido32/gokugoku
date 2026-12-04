import type { FC } from 'react';

import { ChildSectionPresenter, type ChildSectionProps } from './presenter';

// 子ども1人分の、種類と量の入力
export const ChildSection: FC<ChildSectionProps> = (props) => <ChildSectionPresenter {...props} />;

export type { ChildSectionProps } from './presenter';
