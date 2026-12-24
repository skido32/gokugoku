import type { MetadataRoute } from 'next';

import { SITE_URL } from '@/lib/site';

// 静的出力で、ビルドのときに sitemap.xml を書き出す
export const dynamic = 'force-static';

// 検索に載せるページだけを並べる。招待の受け口は載せない(design.md 5.5)
const PATHS = ['/', '/support/', '/privacy/', '/terms/'];

export default function sitemap(): MetadataRoute.Sitemap {
  return PATHS.map((path) => ({ url: `${SITE_URL}${path}` }));
}
