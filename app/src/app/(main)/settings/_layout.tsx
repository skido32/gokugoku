import { Stack } from 'expo-router';

import { useTheme } from '@/hooks/use-theme';

// 設定のタブの中で、子どもの変更や招待の画面に進む
export default function SettingsLayout() {
  const { colors } = useTheme();

  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />;
}
