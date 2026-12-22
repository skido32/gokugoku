import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'ページが見つかりません' };

export default function NotFound() {
  return (
    <main className="doc">
      <div className="doc-head">
        <h1 className="zen">ページが見つかりません</h1>
        <p className="muted">住所が変わったか、なくなったページです。</p>
        <p>
          <Link href="/">トップへ戻る</Link>
        </p>
      </div>
    </main>
  );
}
