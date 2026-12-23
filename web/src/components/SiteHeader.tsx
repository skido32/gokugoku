import Link from 'next/link';

import { Drops } from '@/components/Drops';

export function SiteHeader() {
  return (
    <header className="header">
      <Link href="/" className="logo" aria-label="ゴクゴク トップへ">
        <Drops width={52} />
        <span className="zen logo-name">ゴクゴク</span>
      </Link>
      <Link href="/#download" className="pill">
        ダウンロード
      </Link>
    </header>
  );
}
