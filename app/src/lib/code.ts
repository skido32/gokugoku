// 招待コード・引き継ぎコードの入力を、API と同じ規則で正規化する(design.md 4.7)。
// 小文字は大文字に、区切りの記号や空白は除く
export function normalizeCode(input: string, length: number): string {
  return input
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, '')
    .slice(0, length);
}
