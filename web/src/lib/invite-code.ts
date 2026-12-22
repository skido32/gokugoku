// 招待コードの形(api の SecretCode と同じ。紛らわしい 0, 1, I, O を除いた32種の8文字)
const ALPHABET = /^[2-9A-HJ-NP-Z]{8}$/;

// URL の末尾からコードを取り出す。入力の揺れ(小文字、ハイフン)は吸収し、形に合わなければ null
export function inviteCodeFromPath(pathname: string): string | null {
  const match = pathname.match(/^\/invite\/([^/]+)\/?$/);
  if (!match) return null;
  let raw: string;
  try {
    raw = decodeURIComponent(match[1]);
  } catch {
    return null;
  }
  const code = raw.toUpperCase().replace(/[^0-9A-Z]/g, '');
  return ALPHABET.test(code) ? code : null;
}
