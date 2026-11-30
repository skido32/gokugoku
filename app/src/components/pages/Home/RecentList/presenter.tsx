import type { FC } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fonts, sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import type { RowView } from '../hooks';

export type RecentListProps = { rows: RowView[]; onResend: (clientRequestId: string) => void };

export const RecentListPresenter: FC<RecentListProps> = ({ rows, onResend }) => {
  const { colors, childColors } = useTheme();

  return (
    <View style={styles.list}>
      <Text accessibilityRole="header" style={[styles.heading, { color: colors.textMuted }]}>
        直近24時間
      </Text>
      {rows.length === 0 && <Text style={[styles.empty, { color: colors.textMuted }]}>まだ記録がありません</Text>}
      {rows.map((row) => (
        <View key={row.key} style={[styles.row, { borderBottomColor: colors.border }]}>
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
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  list: { marginTop: 20 },
  heading: { fontSize: 13, fontWeight: '700', marginBottom: 4 },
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
