import { inviteCodeFromUrl, pendingInvite } from '@/lib/invite-link';

// アプリの外から開かれた URL を、画面に渡す前に受け取る(design.md 5.3)。
// 招待リンクなら、コードを預けて最初の画面へ(起動中なら、今の画面のまま)。行き先は、ログインの状態で決める
export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }): string | null {
  try {
    if (!/(?:^|[/:])invite\//.test(path)) return path;
    const code = inviteCodeFromUrl(path);
    if (code !== null) pendingInvite.set(code);
    return initial ? '/' : null;
  } catch {
    // ここで投げると、アプリが落ちる
    return '/';
  }
}
