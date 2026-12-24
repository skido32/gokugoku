'use client';

import { useInvite } from './hooks';
import { InvitePresenter } from './presenter';

export function InviteView() {
  return <InvitePresenter {...useInvite()} />;
}
