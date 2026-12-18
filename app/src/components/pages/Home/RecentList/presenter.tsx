import type { FC } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import Svg, { Path, Rect } from 'react-native-svg';

import { fonts, sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { appear, disappear, reorder } from '@/lib/motion';

import type { RowView } from '../hooks';

export type RecentListProps = { rows: RowView[]; onResend: (clientRequestId: string) => void; onShowAll: () => void };

export const RecentListPresenter: FC<RecentListProps> = ({ rows, onResend, onShowAll }) => {
  const { colors, childColors } = useTheme();

  return (
    <View style={styles.list}>
      <View style={styles.headingRow}>
        <View style={styles.headingLabel}>
          <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={colors.focus} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M9.5 2.5h5l-.6 3h-3.8z" />
            <Path d="M8 5.5h8v2.5H8z" />
            <Rect x={7} y={8} width={10} height={13.5} rx={3} />
            <Path d="M10 12.5h2M10 16h2" />
          </Svg>
          <Text accessibilityRole="header" style={[styles.heading, { color: colors.text }]}>
            直近の記録
          </Text>
        </View>
        <Pressable accessibilityRole="link" accessibilityHint="履歴を開きます" onPress={onShowAll} hitSlop={8} style={styles.showAll}>
          <Text style={[styles.showAllLabel, { color: colors.accent }]}>すべて見る</Text>
        </Pressable>
      </View>
      {rows.length === 0 && <Text style={[styles.empty, { color: colors.textMuted }]}>まだ記録がありません</Text>}
      {rows.map((row) => (
        <Animated.View key={row.key} entering={appear} exiting={disappear} layout={reorder} style={[styles.row, { borderBottomColor: colors.border }]}>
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
          <View style={styles.side}>
            {row.status === 'sent' ? (
              <Text style={[styles.recorder, { color: colors.textMuted }]}>{row.recorder}</Text>
            ) : row.status === 'sending' ? (
              <Text style={[styles.recorder, { color: colors.textMuted }]}>送信中…</Text>
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${row.time}の記録を、もう一度送る`}
                onPress={() => row.clientRequestId && onResend(row.clientRequestId)}
                style={[styles.resend, { borderColor: colors.accent }]}>
                <Text style={[styles.resendLabel, { color: colors.accent }]}>未送信・再送</Text>
              </Pressable>
            )}
          </View>
        </Animated.View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  list: { marginTop: 20 },
  headingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headingLabel: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  heading: { fontSize: 14, fontWeight: '700' },
  showAll: { minHeight: sizes.minTouch, justifyContent: 'center' },
  showAllLabel: { fontSize: 13, fontWeight: '500' },
  empty: { fontSize: 14, paddingVertical: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  time: { fontFamily: fonts.roundedMedium, fontSize: 16, minWidth: 52 },
  body: { flex: 1, gap: 2 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  itemText: { flexShrink: 1, fontSize: 14 },
  side: { alignItems: 'flex-end' },
  recorder: { fontSize: 12 },
  resend: { minHeight: sizes.minTouch, justifyContent: 'center', paddingHorizontal: 10, borderRadius: 12, borderWidth: 1 },
  resendLabel: { fontSize: 12, fontWeight: '700' },
});
