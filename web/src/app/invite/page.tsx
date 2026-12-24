import type { Metadata } from 'next';

import { InviteView } from '@/components/InviteView';
import { OPEN_GRAPH } from '@/lib/metadata';

// /invite/<コード> は、すべてこのページで返す(public/_redirects)
// 共有したときの画像と説明文は、招待を受け取った人に向けたものにする。
// 画像は /invite/ の下に置くと、上の書き換えに当たって画像が返らないため、/images/ に置いて指す(design.md 5.5)
const INVITE_IMAGE = { url: '/images/og-invite.png', width: 1200, height: 630, alt: 'ゴクゴクのロゴと「家族から、招待が届いています」の文字' };

export const metadata: Metadata = {
  title: '家族への招待',
  description: '家族から、授乳記録アプリ「ゴクゴク」への招待が届いています。リンクを開くと、参加の画面に進みます。',
  robots: { index: false, follow: false },
  openGraph: { ...OPEN_GRAPH, images: [INVITE_IMAGE] },
  twitter: { card: 'summary_large_image', images: [INVITE_IMAGE] },
};

export default function Invite() {
  return <InviteView />;
}
