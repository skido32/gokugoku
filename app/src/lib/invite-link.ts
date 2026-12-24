import { INVITATION_CODE_LENGTH } from '@/lib/invitation';

// 招待リンクで受け取ったコード(design.md 5.3)。
// ログインの状態で行き先が変わるため、リンクを開いたらいったんここに預け、使ったら捨てる。
// 覚えるのはメモリだけ(保存しない)
const CODE_PATTERN = new RegExp(`^[2-9A-HJ-NP-Z]{${INVITATION_CODE_LENGTH}}$`);

// https://gokugoku.skido.dev/invite/<コード> と gokugoku://invite/<コード> の両方から取り出す。
// コードの形(API と同じ文字の8文字)に合わなければ null
export function inviteCodeFromUrl(url: string): string | null {
  const match = url.match(/(?:^|[/:])invite\/([^/?#]+)/);
  if (!match) return null;
  const code = decodeURIComponent(match[1]).toUpperCase();
  return CODE_PATTERN.test(code) ? code : null;
}

let pending: string | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

export const pendingInvite = {
  get: (): string | null => pending,
  set: (code: string) => {
    pending = code;
    emit();
  },
  // 使ったら捨てる。同じリンクで、2回進まないように
  take: (): string | null => {
    const code = pending;
    pending = null;
    if (code !== null) emit();
    return code;
  },
  subscribe: (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
