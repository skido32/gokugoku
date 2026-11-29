import { Text } from 'react-native';

import { Screen } from '@/components/screen';
import { useTheme } from '@/hooks/use-theme';

export default function SettingsScreen() {
  const { colors } = useTheme();

  return (
    <Screen title="設定">
      <Text style={{ color: colors.textMuted }}>設定は、これから作ります。</Text>
    </Screen>
  );
}
