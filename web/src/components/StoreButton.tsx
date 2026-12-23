import { APP_STORE_URL } from '@/lib/site';

// App Store へのボタン。Android 版は出していないため、iPhone 版だけ(design.md 5.5)
export function StoreButton({ compact = false }: { compact?: boolean }) {
  return (
    <a href={APP_STORE_URL} className="store">
      <svg viewBox="0 0 24 24" width={22} height={22} fill="none" stroke="#FFFFFF" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3v12M7 10l5 5 5-5M5 20h14" />
      </svg>
      {compact ? (
        <span className="store-label">App Store で入手</span>
      ) : (
        <span className="store-text">
          <span className="store-small">iPhone 版</span>
          <span className="store-label">App Store で入手</span>
        </span>
      )}
    </a>
  );
}
