import type { FC } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { LayoutAnimationConfig } from 'react-native-reanimated';

import { AmountEditor, type EditorItem } from '@/components/AmountEditor';
import { HeaderWave } from '@/components/HeaderWave';
import { MascotMark } from '@/components/MascotMark';
import { Screen } from '@/components/Screen';
import { useTheme } from '@/hooks/use-theme';
import type { FeedingKind } from '@/lib/api';
import type { FeedingEdit } from '@/lib/home-view';
import { appear, disappear } from '@/lib/motion';

import { ChildCard } from './ChildCard';
import { FeedButtons } from './FeedButtons';
import type { ChildView, Layout, RecordedBarView, RowView } from './hooks';
import { IdleNotice } from './IdleNotice';
import { OfflineNotice } from './OfflineNotice';
import { RecentList } from './RecentList';
import { RecordedBar } from './RecordedBar';
import { SharingBadge } from './SharingBadge';

type Props = {
  familyName: string;
  sharing: string | null; // 「パパ・ママで共有中」。家族が1人なら null
  offline: { pending: boolean } | null; // 通信できない間。pending: 未送信の記録がある
  idle: { since: string } | null; // 操作がなく、取り込みを止めている間。since: 最後に取り込めた時刻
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
  sharing,
  offline,
  idle,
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
  const { colors } = useTheme();

  return (
    <Screen
      title="ゴクゴク"
      subtitle={familyName}
      titleIcon={<MascotMark />}
      background={<HeaderWave />}
      headerRight={sharing ? <SharingBadge label={sharing} /> : undefined}>
      {/* 画面を開いたときは、カードや行を一斉に動かさない。その後に増えたものだけ動かす */}
      <LayoutAnimationConfig skipEntering>
        <View style={styles.root} onTouchStart={onTouch}>
          <ScrollView contentContainerStyle={styles.scroll}>
            {offline && <OfflineNotice pending={offline.pending} />}
            {idle && <IdleNotice since={idle.since} />}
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
            {/* 帯の位置の基準は、余白のない箱にする。React Native は bottom の % を余白を除いた高さで測るので、
                余白のある箱を基準にすると、その分だけ帯が下がってボタンに重なる。
                ボタンの間隔(gap)もこの箱で付ける。FeedButtons は箱を作らずにボタンを並べるため */}
            <View style={styles.buttons}>
              {/* 帯の箱は常に置き、帯ごとに出し入れの動きを付ける(箱ごと消すと、消える動きが見えないため)。
                  空の箱が下の画面のタップを奪わないよう、箱自身はタップを受けない */}
              <View style={styles.overlay}>
                {error && (
                  <Animated.View entering={appear} exiting={disappear}>
                    <Pressable accessibilityRole="button" accessibilityHint="閉じる" onPress={onDismissError}>
                      <Text maxFontSizeMultiplier={1.4} style={[styles.error, { backgroundColor: colors.notice, color: colors.onNotice }]} accessibilityLiveRegion="polite">
                        {error}
                      </Text>
                    </Pressable>
                  </Animated.View>
                )}
                {recordedBar && (
                  <Animated.View entering={appear} exiting={disappear}>
                    <RecordedBar bar={recordedBar} onChangeKind={onChangeKind} onUndo={onUndo} onEdit={onOpenEditor} />
                  </Animated.View>
                )}
              </View>

              <FeedButtons layout={layout} childViews={childViews} allButton={allButton} onFeed={onFeed} onFeedAll={onFeedAll} />
            </View>
          </View>
        </View>
        {editor && <AmountEditor key={editor.key} title={editor.title} items={editor.items} onSave={onSaveEditor} onClose={onCloseEditor} />}
      </LayoutAnimationConfig>
    </Screen>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingBottom: 16 },
  cards: { flexDirection: 'row', gap: 12 },
  bottom: { paddingTop: 8, paddingBottom: 12 },
  buttons: { gap: 10 },
  overlay: { position: 'absolute', left: 0, right: 0, bottom: '100%', gap: 8, paddingBottom: 16, pointerEvents: 'box-none' },
  error: { fontSize: 14, fontWeight: '700', padding: 12, borderRadius: 14, overflow: 'hidden' },
});
