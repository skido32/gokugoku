import type { Metadata, Viewport } from 'next';
import { Zen_Maru_Gothic } from 'next/font/google';

import { SiteFooter } from '@/components/SiteFooter';
import { SiteHeader } from '@/components/SiteHeader';
import { OPEN_GRAPH } from '@/lib/metadata';
import { SITE_URL } from '@/lib/site';

import './globals.css';

// 見出しの書体。ビルドのときに取り込み、このサイトから配る(見る人の通信を Google に送らない)。
// 日本語は字数が多く、先読みすると重いため、先読みしない
const zen = Zen_Maru_Gothic({ weight: ['500', '700'], subsets: ['latin'], variable: '--font-zen', preload: false, display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'ゴクゴク - 双子の授乳記録', template: '%s | ゴクゴク' },
  description: '双子の授乳を、ボタンひとつで記録。パートナーのスマホでも、開けば同じ記録を見られます。無料・広告なし・会員登録なし。',
  openGraph: OPEN_GRAPH,
  // 共有したときの画像(opengraph-image.png)を、X でも大きく出す
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = { themeColor: '#FBF5EF' };

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="ja" className={zen.variable}>
      <body>
        <SiteHeader />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
