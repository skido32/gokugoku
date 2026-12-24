import type { AmountSuggestion, FeedingKind } from '@/lib/api';

// 量の入力(design.md 4.12, F-FEED-13)
export const AMOUNT_MIN = 0;
export const AMOUNT_MAX = 500;
export const AMOUNT_STEP = 10;
export const FREQUENT_LIMIT = 5;
const FALLBACK_CHOICES = [20, 40, 60, 80, 100]; // よく使う量が5つに満たないときの補い

export function clampAmount(value: number): number {
  return Math.min(AMOUNT_MAX, Math.max(AMOUNT_MIN, Math.round(value)));
}

// ±ボタン。空のときに＋を押すと 10ml、−は何もしない
export function stepAmount(value: number | null, direction: 1 | -1): number | null {
  if (value === null) return direction === 1 ? AMOUNT_STEP : null;
  return clampAmount(value + direction * AMOUNT_STEP);
}

// テンキーの入力。数字以外は除き、上限で止める。空なら null
export function parseAmount(text: string): number | null {
  const digits = text.replace(/[^0-9]/g, '');
  return digits === '' ? null : clampAmount(Number(digits));
}

// その子・その種類の「よく使う量」(サーバーが前回の量を含めて返す)を5つにそろえ、小さい順に並べる
export function frequentChoices(suggestion: AmountSuggestion | undefined): number[] {
  const choices = [...(suggestion?.frequent_ml ?? [])];
  for (const fallback of FALLBACK_CHOICES) {
    if (choices.length >= FREQUENT_LIMIT) break;
    if (!choices.includes(fallback)) choices.push(fallback);
  }
  return choices.slice(0, FREQUENT_LIMIT).sort((a, b) => a - b);
}

// その子の、同じ種類の前回の量。「よく使う量」の中で「前回」と印を付ける(最初の値には入れない。design.md 4.12)。
// 量を持たない母乳は null
export function lastAmount(kind: FeedingKind, suggestions: Partial<Record<FeedingKind, AmountSuggestion>>): number | null {
  if (kind === 'breast') return null;
  return suggestions[kind]?.last_ml ?? null;
}
