const FALLBACK = 'Asia/Tokyo'; // API の既定と同じ

// 端末のタイムゾーン(IANA の名前)。家族を作るときに送り、履歴の日付の区切りに使う(design.md 4.5)
export function deviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || FALLBACK;
  } catch {
    return FALLBACK;
  }
}
