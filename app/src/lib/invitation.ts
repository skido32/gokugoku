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

export type InvitationShare = { message: string; url?: string };

// 共有のシートに渡す中身(design.md 5.3)。リンクを開けないときのためのコードを先に書き、リンクは最後に置く。
// iOS はリンクを url で渡す(共有のシートが Web の共有用の情報を読み、ページの画像とタイトルを出すため)。
// Android は url を使わないため、文面の最後に入れる
export function invitationShare(code: string, os: string): InvitationShare {
  const message = [
    'ゴクゴクで、いっしょに授乳を記録しましょう。',
    '',
    `アプリの「招待コードで参加」から入れる場合のコード: ${formatCode(code)}(7日間有効)`,
    '',
    '下のリンクを開くと、参加の画面に進みます。',
  ].join('\n');
  const link = invitationLink(code);
  return os === 'ios' ? { message, url: link } : { message: `${message}\n${link}` };
}

// 有効期限を「12月7日」のように出す(端末の時刻で)
export function formatExpiry(expiresAt: string): string {
  const date = new Date(expiresAt);
  return `${date.getMonth() + 1}月${date.getDate()}日`;
}
