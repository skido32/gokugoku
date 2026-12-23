import { SITE_URL } from '@/lib/site';

// 招待コードの見せ方と、パートナーに送る文面(F-FAM-3)
export const INVITATION_CODE_LENGTH = 8;

// 読み上げやすいよう、4文字ずつ区切る
export function formatCode(code: string): string {
  return code.match(/.{1,4}/g)?.join('-') ?? code;
}

// 招待リンク(design.md 5.3)。アプリが入っていればアプリが開き、なければ Web の受け口がストアへ案内する
export function invitationLink(code: string): string {
  return `${SITE_URL}/invite/${code}`;
}

// リンクを先に置く(押せば進めるため)。リンクを開けないときのために、コードも添える
export function invitationMessage(code: string): string {
  return [
    'ゴクゴクで、いっしょに授乳を記録しましょう。',
    '下のリンクを開くと、参加の画面に進みます。',
    invitationLink(code),
    '',
    `アプリの「招待コードで参加」から入れる場合のコード: ${formatCode(code)}(7日間有効)`,
  ].join('\n');
}

// 有効期限を「12月7日」のように出す(端末の時刻で)
export function formatExpiry(expiresAt: string): string {
  const date = new Date(expiresAt);
  return `${date.getMonth() + 1}月${date.getDate()}日`;
}
