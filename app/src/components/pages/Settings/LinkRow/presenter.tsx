import type { FC } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '@/hooks/use-theme';

export type LinkRowProps = {
  label: string;
  value?: string; // 今の値(呼び名など)
  chevron?: boolean; // 次の画面に進む
  danger?: boolean; // 取り消せない操作
  loading?: boolean;
  onPress: () => void;
};

export const LinkRowPresenter: FC<LinkRowProps> = ({ label, value, chevron = false, danger = false, loading = false, onPress }) => {
  const { colors } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={value ? `${label}、${value}` : label}
      accessibilityState={{ disabled: loading, busy: loading }}
      disabled={loading}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.accentSoft }]}>
      <Text style={[styles.label, { color: danger ? colors.accent : colors.text }]}>{label}</Text>
      {value ? (
        <Text numberOfLines={1} style={[styles.value, { color: colors.textMuted }]}>
          {value}
        </Text>
      ) : null}
      {loading ? <ActivityIndicator color={colors.accent} /> : null}
      {chevron && !loading ? (
        <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
          <Path d="M9 6l6 6-6 6" stroke={colors.textMuted} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      ) : null}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 16 },
  label: { flex: 1, fontSize: 16, fontWeight: '700' },
  value: { flexShrink: 1, fontSize: 15 },
});
