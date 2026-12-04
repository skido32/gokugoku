import type { FC } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Screen, type ScreenProps } from '@/components/Screen';
import { useTheme } from '@/hooks/use-theme';

export type LoadingScreenProps = Partial<Omit<ScreenProps, 'children'>>;

export const LoadingScreenPresenter: FC<LoadingScreenProps> = ({ title, ...screen }) => {
  const { colors } = useTheme();

  if (title === undefined) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  return (
    <Screen title={title} {...screen}>
      <ActivityIndicator color={colors.accent} style={styles.inScreen} />
    </Screen>
  );
};

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center' },
  inScreen: { marginTop: 48 },
});
