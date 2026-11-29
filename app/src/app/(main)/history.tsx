import { Text } from 'react-native';

import { Screen } from '@/components/screen';
import { useTheme } from '@/hooks/use-theme';

export default function HistoryScreen() {
  const { colors } = useTheme();

  return (
    <Screen title="履歴">
      <Text style={{ color: colors.textMuted }}>履歴は、これから作ります。</Text>
    </Screen>
  );
}
