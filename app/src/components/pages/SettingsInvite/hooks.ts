import { router } from 'expo-router';

import { useInvitation } from '@/hooks/use-invitation';

// 設定 → 招待(UC-6)。開くたびに新しいコードを出す
export const useSettingsInvite = () => ({ ...useInvitation('settings'), onBack: () => router.back() });
