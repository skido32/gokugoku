import type { FC } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { KindSegment } from '@/components/KindSegment';
import { sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { FeedingKind } from '@/lib/api';

import type { RecordedBarView } from '../hooks';

export type RecordedBarProps = {
  bar: RecordedBarView;
  onChangeKind: (kind: FeedingKind) => void;
  onUndo: () => void;
  onEdit: () => void;
};

// 帯はボタンの上に重なるので、文字を最大にしても画面を覆わないよう、拡大に上限をつける
const MAX_SCALE = 1.4;

export const RecordedBarPresenter: FC<RecordedBarProps> = ({ bar, onChangeKind, onUndo, onEdit }) => {
  const { colors } = useTheme();

  return (
    <View
      accessibilityLiveRegion="polite"
      style={[styles.bar, { backgroundColor: colors.surface, borderColor: colors.border, boxShadow: '0 6px 20px rgba(74, 58, 53, 0.18)' }]}>
      <View style={styles.header}>
        <Text maxFontSizeMultiplier={MAX_SCALE} style={[styles.title, { color: colors.text }]}>{bar.title}</Text>
        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !bar.canEdit }}
            disabled={!bar.canEdit}
            onPress={onEdit}
            hitSlop={6}
            style={[styles.undo, !bar.canEdit && styles.waiting]}>
            <Text maxFontSizeMultiplier={MAX_SCALE} style={[styles.undoLabel, { color: colors.accent }]}>
              {bar.editLabel}
            </Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={onUndo} hitSlop={6} style={styles.undo}>
            <Text maxFontSizeMultiplier={MAX_SCALE} style={[styles.undoLabel, { color: colors.textMuted }]}>取り消し</Text>
          </Pressable>
        </View>
      </View>

      {bar.warnings.map((warning) => (
        <Text key={warning} maxFontSizeMultiplier={MAX_SCALE} style={[styles.notice, { backgroundColor: colors.notice, color: colors.onNotice }]}>
          {warning}
        </Text>
      ))}

      {bar.kinds.length > 0 ? (
        <Text maxFontSizeMultiplier={MAX_SCALE} style={[styles.kinds, { color: colors.textMuted }]}>
          {bar.kinds.map((item) => `${item.name} ${item.kind}`).join('・')}
        </Text>
      ) : (
        <KindSegment
          value={bar.selectedKind}
          onChange={onChangeKind}
          accessibilityLabel="種類"
          compact
          disabled={!bar.canChangeKind}
          maxFontSizeMultiplier={MAX_SCALE}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  bar: { gap: 10, padding: 14, borderRadius: 20, borderWidth: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: { flexShrink: 1, fontSize: 16, fontWeight: '700' },
  actions: { flexDirection: 'row', gap: 12 },
  undo: { minHeight: sizes.minTouch, justifyContent: 'center', paddingHorizontal: 8 },
  undoLabel: { fontSize: 15, fontWeight: '700' },
  notice: { fontSize: 14, fontWeight: '700', padding: 10, borderRadius: 12, overflow: 'hidden' },
  kinds: { fontSize: 14 },
  waiting: { opacity: 0.5 },
});
