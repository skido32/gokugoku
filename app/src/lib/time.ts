// 時刻の扱い(design.md 4.5)。経過時間は、端末の時計のずれを server_time で補正して出す(F-VIEW-2)
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

// 端末の時計に足すと、サーバーの時刻になる差
export function clockOffset(serverTime: string, receivedAt: number): number {
  return Date.parse(serverTime) - receivedAt;
}

// 「たった今」「12分前」「2時間10分前」「3日前」
export function elapsedLabel(fedAt: string, now: number): string {
  const diff = Math.max(0, now - Date.parse(fedAt));
  if (diff < MINUTE) return 'たった今';
  if (diff < HOUR) return `${Math.floor(diff / MINUTE)}分前`;
  if (diff < DAY) {
    const hours = Math.floor(diff / HOUR);
    const minutes = Math.floor((diff % HOUR) / MINUTE);
    return minutes === 0 ? `${hours}時間前` : `${hours}時間${minutes}分前`;
  }
  return `${Math.floor(diff / DAY)}日前`;
}

// 家族のメンバーが最後に使った日(F-FAM-6)。サーバーは1日単位でしか記録しないため、
// 2日未満は今日か昨日か分からず、まとめて「最近」とする
export function lastUsedLabel(lastUsedAt: string, now: number): string {
  const days = Math.floor(Math.max(0, now - Date.parse(lastUsedAt)) / DAY);
  return days < 2 ? '最近使っています' : `${days}日前に使いました`;
}

// 経過時間を、数字(大きく出す)と単位に分ける。「前回から」の見出しの下に出すため、末尾の「前」は落とす。
// 「2時間10分前」→ 2 / 時間 / 10 / 分。「たった今」は、そのまま1つ
export function elapsedParts(label: string): { text: string; number: boolean }[] {
  const text = label.replace(/前$/, '');
  return (text.match(/\d+|\D+/g) ?? []).map((part) => ({ text: part, number: /^\d+$/.test(part) }));
}

// 「14:05」。今日でなければ「昨日 23:40」「11/28 23:40」(端末の時刻で)
export function clockLabel(time: string, now: number): string {
  const date = new Date(time);
  const hhmm = `${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`;
  const today = new Date(now);
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  if (date.getTime() >= startOfToday) return hhmm;
  if (date.getTime() >= startOfToday - DAY) return `昨日 ${hhmm}`;
  return `${date.getMonth() + 1}/${date.getDate()} ${hhmm}`;
}

// 次の分の変わり目までの時間(1分ごとの表示の更新を、分の変わり目にそろえる)
export function msUntilNextMinute(now: number): number {
  return MINUTE - (now % MINUTE);
}

// 「12月2日 14:30」(端末の時刻で)。引き継ぎコードの期限など、日付と時刻の両方が要るとき
export function dateTimeLabel(iso: string): string {
  const date = new Date(iso);
  return `${date.getMonth() + 1}月${date.getDate()}日 ${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`;
}
