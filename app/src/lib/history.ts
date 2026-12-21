import type { Feeding } from '@/lib/api';

// 履歴の並べ方(F-VIEW-3, F-VIEW-4)。日付の区切りは、家族のタイムゾーンで決める(design.md 4.5)
export const BACKFILL_DAYS = 365; // F-DATA-4。これより前の時刻は、打ち間違いとして記録できない(記録は、使っている間は消えない)

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];

const formatters = new Map<string, Intl.DateTimeFormat>();
function formatter(timeZone: string, kind: 'day' | 'time'): Intl.DateTimeFormat {
  const key = `${timeZone}:${kind}`;
  let cached = formatters.get(key);
  if (!cached) {
    cached =
      kind === 'day'
        ? new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' })
        : new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
    formatters.set(key, cached);
  }
  return cached;
}

// その時刻が、家族のタイムゾーンで何日か(「2026-12-01」)
export function dayKey(at: Date | string, timeZone: string): string {
  return formatter(timeZone, 'day').format(new Date(at));
}

// 「9:05」(家族のタイムゾーンで)
export function timeLabel(at: Date | string, timeZone: string): string {
  const [hour, minute] = formatter(timeZone, 'time').format(new Date(at)).split(':');
  return `${Number(hour)}:${minute}`;
}

// 「今日」「昨日」「11月29日(土)」
export function dayLabel(key: string, now: Date, timeZone: string): string {
  if (key === dayKey(now, timeZone)) return '今日';
  if (key === dayKey(new Date(now.getTime() - 24 * 60 * 60_000), timeZone)) return '昨日';
  const [year, month, day] = key.split('-').map(Number);
  const weekday = WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
  // 記録は使っている間は残るので、去年より前の日には年を添える
  const thisYear = Number(dayKey(now, timeZone).slice(0, 4));
  return `${year === thisYear ? '' : `${year}年`}${month}月${day}日(${weekday})`;
}

export type HistoryRow = { operationId: string; fedAt: string; feedings: Feeding[] };
export type HistorySection = { key: string; rows: HistoryRow[] };

// 新しい順の記録を、日付ごと・操作(「全員」の束ね)ごとにまとめる
export function groupHistory(feedings: Feeding[], timeZone: string): HistorySection[] {
  const sections: HistorySection[] = [];
  const rows = new Map<string, HistoryRow>();
  for (const feeding of feedings) {
    const existing = rows.get(feeding.operation_id);
    if (existing) {
      existing.feedings.push(feeding);
      continue;
    }
    const row: HistoryRow = { operationId: feeding.operation_id, fedAt: feeding.fed_at, feedings: [feeding] };
    rows.set(feeding.operation_id, row);
    const key = dayKey(feeding.fed_at, timeZone);
    const last = sections.at(-1);
    if (last?.key === key) last.rows.push(row);
    else sections.push({ key, rows: [row] });
  }
  return sections;
}
