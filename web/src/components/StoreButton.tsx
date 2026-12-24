import { APP_STORE_LIVE, APP_STORE_URL } from '@/lib/site';

// App Store へのボタン。Android 版は出していないため、iPhone 版だけ(design.md 5.5)。
// ストアに出るまでは、押せない「近日公開」の表示にする
export function StoreButton({ compact = false }: { compact?: boolean }) {
  const label = APP_STORE_LIVE ? 'App Store で入手' : 'App Store で近日公開';
  const content = (
    <>
      {APP_STORE_LIVE ? (
        <svg viewBox="0 0 24 24" width={22} height={22} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3v12M7 10l5 5 5-5M5 20h14" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" width={22} height={22} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      )}
      {compact ? (
        <span className="store-label">{label}</span>
      ) : (
        <span className="store-text">
          <span className="store-small">iPhone 版</span>
          <span className="store-label">{label}</span>
        </span>
      )}
    </>
  );
  if (!APP_STORE_LIVE) return <span className="store store-soon">{content}</span>;
  return (
    <a href={APP_STORE_URL} className="store">
      {content}
    </a>
  );
}
