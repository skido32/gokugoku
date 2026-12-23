'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

import { inviteCodeFromPath } from '@/lib/invite-code';
import { APP_SCHEME } from '@/lib/site';

const noop = () => () => {};

export type InviteState = { kind: 'loading' } | { kind: 'invalid' } | { kind: 'ready'; code: string };

// 招待の受け口。ページは1つだけ書き出し、コードはブラウザで URL から読む(design.md 5.5)。
// コードは、この画面の外(解析など)には送らない
export const useInvite = () => {
  // 書き出すとき(サーバー側)は URL が分からないため、読み込み中として描く
  const pathname = useSyncExternalStore(noop, () => window.location.pathname, () => null);
  const [copy, setCopy] = useState<'idle' | 'copied' | 'failed'>('idle');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const code = pathname === null ? null : inviteCodeFromPath(pathname);
  const state: InviteState = pathname === null ? { kind: 'loading' } : code === null ? { kind: 'invalid' } : { kind: 'ready', code };

  return {
    state,
    copy,
    openAppUrl: code === null ? null : `${APP_SCHEME}://invite/${code}`,
    onCopy: async () => {
      if (code === null) return;
      clearTimeout(timer.current);
      try {
        await navigator.clipboard.writeText(code);
        setCopy('copied');
      } catch {
        setCopy('failed');
      }
      timer.current = setTimeout(() => setCopy('idle'), 3000);
    },
  };
};
