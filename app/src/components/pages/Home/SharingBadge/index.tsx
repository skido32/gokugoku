import type { FC } from 'react';

import { SharingBadgePresenter, type SharingBadgeProps } from './presenter';

// 「パパ・ママで共有中」。家族で記録を共有していることを示す
export const SharingBadge: FC<SharingBadgeProps> = (props) => <SharingBadgePresenter {...props} />;
