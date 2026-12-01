import type { FC } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, SectionList, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/Screen';
import { fonts, sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { RETENTION_DAYS } from '@/lib/history';

import type { HistoryRowView, HistorySectionView } from './hooks';

type Props = {
  sections: HistorySectionView[];
  refreshing: boolean;
  onRefresh: () => void;
  loadingMore: boolean;
  hasMore: boolean;
  onLoadMore: () => void;
  error: string | null;
  onDismissError: () => void;
  onOpen: (operationId: string) => void;
  onAdd: () => void;
};

export const HistoryPresenter: FC<Props> = ({
  sections,
  refreshing,
  onRefresh,
  loadingMore,
  hasMore,
  onLoadMore,
  error,
  onDismissError,
  onOpen,
  onAdd,
}) => {
  const { colors } = useTheme();

  return (
    <Screen title="履歴">
      {error ? (
        <Pressable accessibilityRole="button" accessibilityHint="閉じる" onPress={onDismissError}>
          <Text style={[styles.error, { backgroundColor: colors.notice, color: colors.onNotice }]} accessibilityLiveRegion="polite">
            {error}
          </Text>
        </Pressable>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityHint="時刻を指定して記録します"
        onPress={onAdd}
        style={({ pressed }) => [styles.add, { borderColor: colors.accent, backgroundColor: colors.surface }, pressed && { opacity: 0.7 }]}>
        <Text style={[styles.addLabel, { color: colors.accent }]}>＋ 記録を追加</Text>
      </Pressable>
      <SectionList
        sections={sections}
        keyExtractor={(row) => row.key}
        renderSectionHeader={({ section }) => (
          <Text accessibilityRole="header" style={[styles.day, { color: colors.textMuted, backgroundColor: colors.background }]}>
            {section.title}
          </Text>
        )}
        renderItem={({ item }) => <Row row={item} onPress={() => onOpen(item.key)} />}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />}
        onEndReached={onLoadMore}
        onEndReachedThreshold={0.5}
        ListEmptyComponent={<Text style={[styles.empty, { color: colors.textMuted }]}>まだ記録がありません</Text>}
        ListFooterComponent={
          loadingMore ? (
            <ActivityIndicator color={colors.accent} style={styles.footer} />
          ) : sections.length > 0 && !hasMore ? (
            <Text style={[styles.end, { color: colors.textMuted }]}>記録は{RETENTION_DAYS}日間残ります</Text>
          ) : undefined
        }
        contentContainerStyle={styles.content}
      />
    </Screen>
  );
};

const Row: FC<{ row: HistoryRowView; onPress: () => void }> = ({ row, onPress }) => {
  const { colors, childColors } = useTheme();
  const summary = row.items.map((item) => `${item.name} ${item.detail}`).join('、');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${row.time}、${summary}、${row.recorder}`}
      accessibilityHint="種類・量・時刻を直します"
      onPress={onPress}
      style={({ pressed }) => [styles.row, { borderBottomColor: colors.border }, pressed && { backgroundColor: colors.accentSoft }]}>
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
    </Pressable>
  );
};

export const HistoryLoading: FC = () => {
  const { colors } = useTheme();

  return (
    <Screen title="履歴">
      <ActivityIndicator color={colors.accent} style={styles.loading} />
    </Screen>
  );
};

const styles = StyleSheet.create({
  content: { paddingBottom: 32 },
  error: { fontSize: 14, fontWeight: '700', padding: 12, borderRadius: 14, overflow: 'hidden', marginBottom: 8 },
  day: { fontFamily: fonts.roundedBold, fontSize: 15, paddingTop: 16, paddingBottom: 6, paddingHorizontal: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 10, paddingHorizontal: 4, borderBottomWidth: StyleSheet.hairlineWidth },
  time: { fontFamily: fonts.roundedMedium, fontSize: 17, minWidth: 52 },
  body: { flex: 1, gap: 2 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  itemText: { flexShrink: 1, fontSize: 15 },
  recorder: { fontSize: 12 },
  empty: { fontSize: 14, paddingVertical: 24, textAlign: 'center' },
  footer: { marginVertical: 16 },
  end: { fontSize: 12, textAlign: 'center', marginVertical: 16 },
  loading: { marginTop: 48 },
  add: { minHeight: sizes.minTouch + 4, borderRadius: sizes.radius.input, borderWidth: 2, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  addLabel: { fontSize: 16, fontWeight: '700' },
});
