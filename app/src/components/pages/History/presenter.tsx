import type { FC } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, SectionList, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Screen } from '@/components/Screen';
import { fonts, sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { RETENTION_DAYS } from '@/lib/history';

import { ChildFilter } from './ChildFilter';
import { FeedingRow } from './FeedingRow';
import type { ChildFilterView, HistorySectionView } from './hooks';

type Props = {
  sections: HistorySectionView[];
  filters: ChildFilterView[] | null;
  selectedChild: string | null;
  onSelectChild: (childId: string | null) => void;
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
  filters,
  selectedChild,
  onSelectChild,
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
    <Screen
      title="履歴"
      headerRight={
        <Pressable
          accessibilityRole="button"
          accessibilityHint="記録し忘れた授乳を、あとから残します"
          onPress={onAdd}
          style={({ pressed }) => [styles.add, { backgroundColor: colors.accentSoft }, pressed && { opacity: 0.7 }]}>
          <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.accent} strokeWidth={2.2} strokeLinecap="round">
            <Path d="M12 5v14M5 12h14" />
          </Svg>
          <Text style={[styles.addLabel, { color: colors.accent }]}>時刻を指定して記録</Text>
        </Pressable>
      }>
      {filters ? <ChildFilter filters={filters} selected={selectedChild} onSelect={onSelectChild} /> : null}
      {error ? (
        <Pressable accessibilityRole="button" accessibilityHint="閉じる" onPress={onDismissError}>
          <Text style={[styles.error, { backgroundColor: colors.notice, color: colors.onNotice }]} accessibilityLiveRegion="polite">
            {error}
          </Text>
        </Pressable>
      ) : null}
      <SectionList
        sections={sections}
        keyExtractor={(row) => row.key}
        // 日ごとに、1枚のカードにまとめる(見出しがカードの上端、最後の行が下端)
        stickySectionHeadersEnabled={false}
        renderSectionHeader={({ section }) => (
          <View style={[styles.cardTop, { backgroundColor: colors.surface }]}>
            <Text accessibilityRole="header" style={[styles.day, { color: colors.text }]}>
              {section.title}
            </Text>
            {section.counts ? <Text style={[styles.counts, { color: colors.textMuted }]}>{section.counts}</Text> : null}
          </View>
        )}
        renderItem={({ item, index, section }) => (
          <View style={[styles.cardRow, { backgroundColor: colors.surface }, index === section.data.length - 1 && styles.cardBottom]}>
            <FeedingRow row={item} last={index === section.data.length - 1} onPress={() => onOpen(item.key)} />
          </View>
        )}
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

const styles = StyleSheet.create({
  content: { paddingBottom: 32 },
  error: { fontSize: 14, fontWeight: '700', padding: 12, borderRadius: 14, overflow: 'hidden', marginBottom: 8 },
  cardTop: { marginTop: 14, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 2, flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, borderTopLeftRadius: sizes.radius.card, borderTopRightRadius: sizes.radius.card },
  cardRow: { paddingHorizontal: 16 },
  cardBottom: { paddingBottom: 6, borderBottomLeftRadius: sizes.radius.card, borderBottomRightRadius: sizes.radius.card },
  day: { fontFamily: fonts.roundedBold, fontSize: 15 },
  counts: { flexShrink: 1, fontSize: 12, textAlign: 'right' },
  empty: { fontSize: 14, paddingVertical: 24, textAlign: 'center' },
  footer: { marginVertical: 16 },
  end: { fontSize: 12, textAlign: 'center', marginVertical: 16 },
  add: { minHeight: sizes.minTouch, paddingHorizontal: 14, borderRadius: 999, flexDirection: 'row', alignItems: 'center', gap: 6 },
  addLabel: { fontSize: 14, fontWeight: '700' },
});
