import type { FC } from 'react';
import { Text } from 'react-native';

import { Screen } from '@/components/Screen';
import { useTheme } from '@/hooks/use-theme';

export const HistoryPresenter: FC = () => {
  const { colors } = useTheme();

  return (
    <Screen title="履歴">
      <Text style={{ color: colors.textMuted }}>履歴は、これから作ります。</Text>
    </Screen>
  );
};
