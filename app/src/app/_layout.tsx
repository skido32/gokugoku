import { ZenMaruGothic_500Medium, ZenMaruGothic_700Bold, useFonts } from '@expo-google-fonts/zen-maru-gothic';
import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';

import { LoadError } from '@/components/LoadError';
import { useDeviceSettings } from '@/hooks/use-device-settings';
import { useInviteLink } from '@/hooks/use-invite-link';
import { useNightScheme } from '@/hooks/use-night-scheme';
import { useSession } from '@/hooks/use-session';
import { useTheme } from '@/hooks/use-theme';
import { createQueryClient } from '@/lib/query-client';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [queryClient] = useState(createQueryClient);

  return (
    <QueryClientProvider client={queryClient}>
      <RootNavigator />
    </QueryClientProvider>
  );
}

// 家族に入っていればホーム、そうでなければ初回ガイドを出す。
// 家族を作る・参加する・引き継ぐと、自分の情報が変わり、自動でホームに切り替わる
function RootNavigator() {
  const { settings, loaded: settingsLoaded } = useDeviceSettings();
  useNightScheme(settings.nightScheme);
  const { scheme, colors } = useTheme();
  const { status, me, retry } = useSession();
  // 読み込みに失敗しても、標準の書体で表示を続ける
  const [fontsLoaded, fontError] = useFonts({ ZenMaruGothic_500Medium, ZenMaruGothic_700Bold });
  // 端末の設定も待つ(夜の配色にする前の画面が、一瞬出ないように)
  const ready = (fontsLoaded || fontError) && status !== 'loading' && settingsLoaded;
  // 招待リンクで預かったコードは、画面を出してから使う
  useInviteLink(ready ? status : 'loading', me);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;
  if (status === 'error') return <LoadError onRetry={retry} />;

  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Protected guard={status === 'ready'}>
          <Stack.Screen name="(main)" />
        </Stack.Protected>
        <Stack.Protected guard={status !== 'ready'}>
          <Stack.Screen name="(onboarding)" />
        </Stack.Protected>
      </Stack>
    </>
  );
}
