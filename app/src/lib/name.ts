// 名前の入力(呼び名・家族名・子どもの名前)。API と同じく、前後の空白を除いて文字数を数える
export const NAME_MAX_LENGTH = 20; // 呼び名(User::NAME_MAX_LENGTH)
export const FAMILY_NAME_MAX_LENGTH = 30; // Family::NAME_MAX_LENGTH
export const CHILD_NAME_MAX_LENGTH = 20; // Child::NAME_MAX_LENGTH

export type NameError = 'blank' | 'too_long';

export function normalizeName(name: string): string {
  return name.trim();
}

export function validateName(name: string, maxLength: number = NAME_MAX_LENGTH): NameError | null {
  const normalized = normalizeName(name);
  if (normalized === '') return 'blank';
  // 絵文字などを1文字と数える(Ruby の String#length と同じ)
  if ([...normalized].length > maxLength) return 'too_long';
  return null;
}
