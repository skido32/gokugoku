import { CHILD_COLORS, type ChildColor } from '@/constants/theme';

export const MAX_CHILDREN = 4; // F-CHILD-3

// 色の名前(読み上げと、色を選ぶボタンの説明)
export const COLOR_LABELS: Record<ChildColor, string> = {
  blue: 'あお',
  pink: 'ピンク',
  green: 'みどり',
  orange: 'オレンジ',
  purple: 'むらさき',
  yellow: 'きいろ',
};

// 家族の中でまだ使われていない、最初の色(API が新しい子に割り当てる順と同じ)
export function firstFreeColor(used: readonly string[]): ChildColor {
  return CHILD_COLORS.find((color) => !used.includes(color)) ?? CHILD_COLORS[0];
}

// 生年月日(API は「2026-10-01」)と、日付の選択欄(Date)の変換。端末の暦の日付で扱う
const pad = (value: number) => String(value).padStart(2, '0');

export function toBirthday(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function fromBirthday(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}
