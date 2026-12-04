import type { FC } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

export type SharingBadgeProps = { label: string };

export const SharingBadgePresenter: FC<SharingBadgeProps> = ({ label }) => {
  const { colors } = useTheme();

  return (
    <View style={[styles.badge, { backgroundColor: colors.surface }]}>
      <View style={[styles.dot, { backgroundColor: colors.online }]} />
      <Text numberOfLines={1} maxFontSizeMultiplier={1.5} style={[styles.label, { color: colors.textMuted }]}>
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, maxWidth: 180 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  label: { flexShrink: 1, fontSize: 12 },
});
