import { Text } from 'react-native';

import { Screen } from '@/components/screen';
import { useTheme } from '@/hooks/use-theme';

export default function IndexScreen() {
  const { colors } = useTheme();

  return (
    <Screen title="ゴクゴク">
      <Text style={{ color: colors.textMuted }}>ホームは、これから作ります。</Text>
    </Screen>
  );
}
