import type { NextConfig } from 'next';

// 静的出力にして、Cloudflare Workers の静的配信に置く(design.md 5.5)。
// 静的出力は Cache Components と Partial Prefetching に対応しないため、使わない
const nextConfig: NextConfig = {
  output: 'export',
  // /support を support.html ではなく support/index.html に書き出し、/support/ にも同じページを返す
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
