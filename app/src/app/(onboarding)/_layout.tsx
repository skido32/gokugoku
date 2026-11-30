import { Stack } from 'expo-router';

import { useTheme } from '@/hooks/use-theme';

export const unstable_settings = { anchor: 'welcome' };

// 初回ガイド(ui-brief.md 5.2)。呼び名 → はじめかた → 家族をつくる(→ パートナーを招待)/ 招待コードで参加 / 引き継ぐ
export default function OnboardingLayout() {
  const { colors } = useTheme();

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Screen name="welcome" />
      <Stack.Screen name="start" />
      <Stack.Screen name="family" />
      <Stack.Screen name="join" />
      <Stack.Screen name="transfer" />
      {/* 家族はもう作ってあるので、戻らせない(閉じるとホームに切り替わる) */}
      <Stack.Screen name="invite-partner" options={{ gestureEnabled: false }} />
    </Stack>
  );
}
