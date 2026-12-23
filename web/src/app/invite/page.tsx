import type { Metadata } from 'next';

import { InviteView } from '@/components/InviteView';

// /invite/<コード> は、すべてこのページで返す(public/_redirects)
export const metadata: Metadata = { title: '家族への招待', robots: { index: false, follow: false } };

export default function Invite() {
  return <InviteView />;
}
