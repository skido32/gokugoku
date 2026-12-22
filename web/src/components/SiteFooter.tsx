import Link from 'next/link';

import { OPERATOR } from '@/lib/site';

export function SiteFooter() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <span>ゴクゴク - 双子の授乳記録 ・ 運営: {OPERATOR}</span>
        <nav className="footer-links" aria-label="このサイトのページ">
          <Link href="/privacy/">プライバシーポリシー</Link>
          <Link href="/terms/">利用規約</Link>
          <Link href="/support/">サポート</Link>
        </nav>
      </div>
    </footer>
  );
}
