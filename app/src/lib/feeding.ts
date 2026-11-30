import type { FeedingKind } from '@/lib/api';

export const FEEDING_KINDS: FeedingKind[] = ['formula', 'breast', 'mixed'];

export const KIND_LABELS: Record<FeedingKind, string> = { formula: 'ミルク', breast: '母乳', mixed: '混合' };

// 量を持つのは、ミルクと混合だけ(F-FEED-4)
export function hasAmount(kind: FeedingKind): boolean {
  return kind !== 'breast';
}

export function recorderLabel(recordedBy: { name: string | null } | null): string {
  return recordedBy?.name ?? '退会したユーザー';
}

// 「ママが2分前に記録済みです」(F-FEED-10)
export function duplicateMessage(name: string | null, secondsAgo: number): string {
  const who = name ?? '家族の方';
  const minutes = Math.floor(secondsAgo / 60);
  return minutes < 1 ? `${who}が1分以内に記録済みです` : `${who}が${minutes}分前に記録済みです`;
}
