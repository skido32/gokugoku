// 呼び名(F-FAM-1)。API と同じく、前後の空白を除き、20文字まで(User::NAME_MAX_LENGTH)
export const NAME_MAX_LENGTH = 20;

export type NameError = 'blank' | 'too_long';

export function normalizeName(name: string): string {
  return name.trim();
}

export function validateName(name: string): NameError | null {
  const normalized = normalizeName(name);
  if (normalized === '') return 'blank';
  // 絵文字などを1文字と数える(Ruby の String#length と同じ)
  if ([...normalized].length > NAME_MAX_LENGTH) return 'too_long';
  return null;
}
