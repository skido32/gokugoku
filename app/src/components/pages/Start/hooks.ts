import { router } from 'expo-router';

import { useSession } from '@/hooks/use-session';

// 初回② はじめかた(ui-brief.md 5.2)
export const useStart = () => {
  const { me } = useSession();

  return {
    name: me?.user.name ?? '',
    onBack: () => (router.canGoBack() ? router.back() : router.replace({ pathname: '/welcome', params: { edit: '1' } })),
    onCreateFamily: () => router.push('/family'),
    onJoin: () => router.push('/join'),
    onTransfer: () => router.push('/transfer'),
  };
};
