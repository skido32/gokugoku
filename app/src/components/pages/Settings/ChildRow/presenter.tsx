import type { FC } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import type { ChildColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ChildRowProps = {
  name: string;
  color: ChildColor;
  kindLabel: string;
  onPress: () => void;
};

export const ChildRowPresenter: FC<ChildRowProps> = ({ name, color, kindLabel, onPress }) => {
  const { colors, childColors } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}、いつもの種類は${kindLabel}`}
      accessibilityHint="名前や色を変えます"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.accentSoft }]}>
      <View style={[styles.dot, { backgroundColor: childColors[color].fill }]} />
      <Text numberOfLines={1} style={[styles.name, { color: colors.text }]}>
        {name}
      </Text>
      <Text style={[styles.kind, { color: colors.textMuted }]}>{kindLabel}</Text>
      <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
        <Path d="M9 6l6 6-6 6" stroke={colors.textMuted} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 16 },
  dot: { width: 16, height: 16, borderRadius: 8 },
  name: { flex: 1, fontSize: 17, fontWeight: '700' },
  kind: { fontSize: 14 },
});
