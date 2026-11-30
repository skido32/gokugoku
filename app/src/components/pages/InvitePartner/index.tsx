import type { FC } from 'react';

import { useInvitePartner } from './hooks';
import { InvitePartnerPresenter } from './presenter';

export const InvitePartner: FC = () => <InvitePartnerPresenter {...useInvitePartner()} />;
