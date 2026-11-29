import type { FC } from 'react';
import { Text } from 'react-native';

import { Screen } from '@/components/Screen';
import { useTheme } from '@/hooks/use-theme';

export const HomePresenter: FC = () => {
  const { colors } = useTheme();

  return (
    <Screen title="ゴクゴク">
      <Text style={{ color: colors.textMuted }}>ホームは、これから作ります。</Text>
    </Screen>
  );
};
