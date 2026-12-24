import { router } from 'expo-router';
import { useEffect, useSyncExternalStore } from 'react';
import { Alert } from 'react-native';

import type { SessionStatus } from '@/hooks/use-session';
import type { Me } from '@/lib/api';
import { pendingInvite } from '@/lib/invite-link';

// 招待リンクで預かったコード(まだ使っていないもの)
export function usePendingInvite(): string | null {
  return useSyncExternalStore(pendingInvite.subscribe, pendingInvite.get);
}

// 預かったコードを、ログインの状態に応じて使う(design.md 5.3)。
// - まだ利用者がいない: 呼び名の画面が「招待を受け取りました」を出す。呼び名を入れると、下の「家族がない」に移る
// - 呼び名はあるが、家族がない: 参加の確認へ進む(コードは自動で確かめる)
// - 家族に入っている: 家族は移さず、すでに入っていることを知らせる
export function useInviteLink(status: SessionStatus, me: Me | null) {
  const code = usePendingInvite();
  const hasName = Boolean(me?.user.name);
  const inFamily = Boolean(me?.family);
  const familyName = me?.family?.name ?? '';

  useEffect(() => {
    if (code === null) return;
    if (status === 'onboarding' && hasName && !inFamily) {
      pendingInvite.take();
      router.push({ pathname: '/join', params: { code } });
    } else if (status === 'ready') {
      pendingInvite.take();
      Alert.alert(
        'すでに家族に入っています',
        `いまは「${familyName}」に入っています。ほかの家族に参加するには、設定から今の家族を抜けてから、もう一度リンクを開いてください。`,
      );
    }
  }, [code, status, hasName, inFamily, familyName]);
}
