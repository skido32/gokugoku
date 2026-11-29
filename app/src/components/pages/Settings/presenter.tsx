import type { FC } from 'react';
import { Text } from 'react-native';

import { Screen } from '@/components/Screen';
import { useTheme } from '@/hooks/use-theme';

export const SettingsPresenter: FC = () => {
  const { colors } = useTheme();

  return (
    <Screen title="設定">
      <Text style={{ color: colors.textMuted }}>設定は、これから作ります。</Text>
    </Screen>
  );
};
