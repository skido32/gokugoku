import type { FC } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import type { HistoryRowView } from '../hooks';

export type FeedingRowProps = { row: HistoryRowView; last: boolean; onPress: () => void };

export const FeedingRowPresenter: FC<FeedingRowProps> = ({ row, last, onPress }) => {
  const { colors, childColors } = useTheme();
  const summary = row.items.map((item) => `${item.name} ${item.detail}`).join('、');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${row.time}、${summary}、${row.recorder}`}
      accessibilityHint="種類・量・時刻を直します"
      onPress={onPress}
      style={({ pressed }) => [styles.row, !last && [styles.divider, { borderBottomColor: colors.border }], pressed && { opacity: 0.6 }]}>
      <Text style={[styles.time, { color: colors.text }]}>{row.time}</Text>
      <View style={styles.body}>
        {row.items.map((item) => (
          <View key={item.childId} style={styles.item}>
            <View style={[styles.dot, { backgroundColor: childColors[item.color].fill }]} />
            <Text style={[styles.itemText, { color: colors.text }]}>
              {item.name}
              <Text style={{ color: colors.textMuted }}> {item.detail}</Text>
            </Text>
          </View>
        ))}
      </View>
      <Text style={[styles.recorder, { color: colors.textMuted }]}>{row.recorder}</Text>
      <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.textMuted} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M9 6l6 6-6 6" />
      </Svg>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, paddingVertical: 10 },
  divider: { borderBottomWidth: StyleSheet.hairlineWidth },
  time: { fontFamily: fonts.roundedMedium, fontSize: 17, minWidth: 52 },
  body: { flex: 1, gap: 2 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  itemText: { flexShrink: 1, fontSize: 15 },
  recorder: { fontSize: 12 },
});
