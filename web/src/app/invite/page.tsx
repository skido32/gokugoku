import type { Metadata } from 'next';

import { InviteView } from '@/components/InviteView';

// /invite/<コード> は、すべてこのページで返す(public/_redirects)
// 共有したときの画像は、招待用(このフォルダの opengraph-image.png)。説明文も、招待を受け取った人に向けたものにする
export const metadata: Metadata = {
  title: '家族への招待',
  description: '家族から、授乳記録アプリ「ゴクゴク」への招待が届いています。リンクを開くと、参加の画面に進みます。',
  robots: { index: false, follow: false },
};

export default function Invite() {
  return <InviteView />;
}
