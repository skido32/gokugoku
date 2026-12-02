import type { FC } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AmountEditor, type EditorItem } from '@/components/AmountEditor';
import { FeedButton } from '@/components/FeedButton';
import { HeaderWave } from '@/components/HeaderWave';
import { MascotMark } from '@/components/MascotMark';
import { Screen } from '@/components/Screen';
import { sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { FeedingKind } from '@/lib/api';
import type { FeedingEdit } from '@/lib/home-view';

import { AllFaces } from './AllFaces';
import { ChildCard } from './ChildCard';
import type { ChildView, Layout, RecordedBarView, RowView } from './hooks';
import { RecentList } from './RecentList';
import { RecordedBar } from './RecordedBar';

type Props = {
  familyName: string;
  offline: { pending: boolean } | null; // 通信できない間。pending: 未送信の記録がある
  layout: Layout;
  childViews: ChildView[];
  allButton: { label: string; cooling: boolean } | null;
  rows: RowView[];
  recordedBar: RecordedBarView | null;
  error: string | null;
  onDismissError: () => void;
  onTouch: () => void;
  onFeed: (childId: string) => void;
  onFeedAll: () => void;
  onChangeKind: (kind: FeedingKind) => void;
  onUndo: () => void;
  onResend: (clientRequestId: string) => void;
  onShowAll: () => void;
  editor: { key: string; title: string; items: EditorItem[] } | null;
  onOpenEditor: () => void;
  onCloseEditor: () => void;
  onSaveEditor: (edits: Record<string, FeedingEdit>) => void;
};

// 上から、経過時間 → 直近の記録 → 授乳ボタン。ボタンは親指の届く下に置く(ui-brief.md 5.1)。
// 3〜4人のときは、子ごとの行(経過時間と、右に授乳ボタン)を下にまとめる
export const HomePresenter: FC<Props> = ({
  familyName,
  offline,
  layout,
  childViews,
  allButton,
  rows,
  recordedBar,
  error,
  onDismissError,
  onTouch,
  onFeed,
  onFeedAll,
  onChangeKind,
  onUndo,
  onResend,
  onShowAll,
  editor,
  onOpenEditor,
  onCloseEditor,
  onSaveEditor,
}) => {
  const { colors, childColors } = useTheme();

  // 1〜2人は「あおに授乳」(名前を大きく)。3〜4人は行の右の「授乳」
  const feedButton = (child: ChildView, height: number, named: boolean) => (
    <FeedButton
      key={child.id}
      label={named ? child.name : '授乳'}
      suffix={named ? 'に授乳' : undefined}
      stacked={named}
      accessibilityLabel={`${child.name}に授乳を記録`}
      fill={childColors[child.color].fill}
      onFill={childColors[child.color].onFill}
      height={height}
      cooling={child.cooling}
      onPress={() => onFeed(child.id)}
    />
  );

  return (
    <Screen title="ゴクゴク" subtitle={familyName} titleIcon={<MascotMark />} background={<HeaderWave />}>
      <View style={styles.root} onTouchStart={onTouch}>
        <ScrollView contentContainerStyle={styles.scroll}>
          {offline && (
            <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={[styles.offline, { backgroundColor: colors.notice }]}>
              <Text style={[styles.offlineTitle, { color: colors.onNotice }]}>電波が届きにくいようです。</Text>
              <Text style={[styles.offlineBody, { color: colors.onNotice }]}>
                {offline.pending ? 'つながったら、自動で送ります。' : '表示が古い場合があります。'}
              </Text>
            </View>
          )}
          {layout !== 'many' && (
            <View style={styles.cards}>
              {childViews.map((child) => (
                <ChildCard key={child.id} child={child} size={layout === 'one' ? 'large' : 'medium'} />
              ))}
            </View>
          )}
          <RecentList rows={rows} onResend={onResend} onShowAll={onShowAll} />
        </ScrollView>

        <View style={styles.bottom}>
          {(recordedBar || error) && (
            <View style={styles.overlay}>
              {error && (
                <Pressable accessibilityRole="button" accessibilityHint="閉じる" onPress={onDismissError}>
                  <Text maxFontSizeMultiplier={1.4} style={[styles.error, { backgroundColor: colors.notice, color: colors.onNotice }]} accessibilityLiveRegion="polite">
                    {error}
                  </Text>
                </Pressable>
              )}
              {recordedBar && <RecordedBar bar={recordedBar} onChangeKind={onChangeKind} onUndo={onUndo} onEdit={onOpenEditor} />}
            </View>
          )}

          {layout === 'one' && feedButton(childViews[0], sizes.feedButton.one, true)}
          {layout === 'two' && (
            <View style={styles.pair}>{childViews.map((child) => feedButton(child, sizes.feedButton.two, true))}</View>
          )}
          {layout === 'many' &&
            childViews.map((child) => (
              <View key={child.id} style={styles.manyRow}>
                <ChildCard child={child} size="compact" />
                <View style={styles.manyButton}>{feedButton(child, sizes.feedButton.many, false)}</View>
              </View>
            ))}
          {allButton && (
            <FeedButton
              label={allButton.label}
              accessibilityLabel={`${allButton.label}を記録`}
              fill={colors.accent}
              onFill={colors.onAccent}
              height={sizes.allButton}
              icon={<AllFaces childColors={childViews.map((child) => child.color)} ring={colors.accent} />}
              cooling={allButton.cooling}
              onPress={onFeedAll}
            />
          )}
        </View>
      </View>
      {editor && <AmountEditor key={editor.key} title={editor.title} items={editor.items} onSave={onSaveEditor} onClose={onCloseEditor} />}
    </Screen>
  );
};

export const HomeLoading: FC = () => {
  const { colors } = useTheme();
  return (
    <Screen title="ゴクゴク" titleIcon={<MascotMark />} background={<HeaderWave />}>
      <ActivityIndicator color={colors.accent} style={styles.loading} />
    </Screen>
  );
};

const styles = StyleSheet.create({
  offline: { padding: 12, borderRadius: 16, marginBottom: 12, gap: 2 },
  offlineTitle: { fontSize: 14, fontWeight: '700' },
  offlineBody: { fontSize: 13 },
  root: { flex: 1 },
  scroll: { paddingBottom: 16 },
  cards: { flexDirection: 'row', gap: 12 },
  bottom: { gap: 10, paddingTop: 8, paddingBottom: 12 },
  overlay: { position: 'absolute', left: 0, right: 0, bottom: '100%', gap: 8, paddingBottom: 8 },
  error: { fontSize: 14, fontWeight: '700', padding: 12, borderRadius: 14, overflow: 'hidden' },
  pair: { flexDirection: 'row', gap: 12 },
  manyRow: { flexDirection: 'row', alignItems: 'stretch', gap: 10 },
  manyButton: { width: 112, flexDirection: 'row' },
  loading: { marginTop: 48 },
});
