// 招待コードの見せ方と、パートナーに送る文面(F-FAM-3)
export const INVITATION_CODE_LENGTH = 8;

// 読み上げやすいよう、4文字ずつ区切る
export function formatCode(code: string): string {
  return code.match(/.{1,4}/g)?.join('-') ?? code;
}

// 招待リンク(design.md 5.3)。受け口の Web の場所が決まるまでは、コードだけを送る
export function invitationLink(code: string, webUrl = process.env.EXPO_PUBLIC_WEB_URL): string | null {
  if (!webUrl) return null;
  return `${webUrl.replace(/\/$/, '')}/invite/${code}`;
}

export function invitationMessage(code: string, link: string | null): string {
  return [
    'ゴクゴクで、いっしょに授乳を記録しましょう。',
    'アプリの「招待コードで参加」から、このコードを入れてください。',
    `招待コード: ${formatCode(code)}(7日間有効)`,
    ...(link ? [link] : []),
  ].join('\n');
}

// 有効期限を「12月7日」のように出す(端末の時刻で)
export function formatExpiry(expiresAt: string): string {
  const date = new Date(expiresAt);
  return `${date.getMonth() + 1}月${date.getDate()}日`;
}
