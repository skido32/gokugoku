import { ZenMaruGothic_500Medium, ZenMaruGothic_700Bold, useFonts } from '@expo-google-fonts/zen-maru-gothic';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { useTheme } from '@/hooks/use-theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const { scheme, colors } = useTheme();
  // 読み込みに失敗しても、標準の書体で表示を続ける
  const [loaded, error] = useFonts({ ZenMaruGothic_500Medium, ZenMaruGothic_700Bold });

  useEffect(() => {
    if (loaded || error) SplashScreen.hideAsync();
  }, [loaded, error]);

  if (!loaded && !error) return null;

  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Screen name="(main)" />
      </Stack>
    </>
  );
}
