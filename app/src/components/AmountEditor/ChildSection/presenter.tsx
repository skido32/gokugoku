import type { FC } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { KindSegment } from '@/components/KindSegment';
import { sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { frequentChoices, lastAmount } from '@/lib/amount';
import type { FeedingKind } from '@/lib/api';

import type { Draft, EditorItem } from '../hooks';
import { AmountChoices } from './AmountChoices';
import { AmountStepper } from './AmountStepper';

export type ChildSectionProps = {
  item: EditorItem;
  draft: Pick<Draft, 'kind' | 'amount'>;
  showName: boolean;
  onChangeKind: (feedingId: string, kind: FeedingKind) => void;
  onStep: (feedingId: string, direction: 1 | -1) => void;
  onStartRepeat: (feedingId: string, direction: 1 | -1) => void;
  onStopRepeat: () => void;
  onChangeText: (feedingId: string, text: string) => void;
  onChoose: (feedingId: string, amount: number) => void;
  onDeleteItem?: (feedingId: string) => void; // 2人以上の記録で、この子の分だけ消す(F-FEED-8)
};

export const ChildSectionPresenter: FC<ChildSectionProps> = ({
  item,
  draft,
  showName,
  onChangeKind,
  onStep,
  onStartRepeat,
  onStopRepeat,
  onChangeText,
  onChoose,
  onDeleteItem,
}) => {
  const { colors, childColors } = useTheme();
  const id = item.feedingId;

  return (
    <View style={styles.section}>
      {showName && (
        <View style={styles.nameRow}>
          <View style={[styles.dot, { backgroundColor: childColors[item.color].fill }]} />
          <Text style={[styles.name, { color: colors.text }]}>{item.childName}</Text>
        </View>
      )}

      <KindSegment value={draft.kind} onChange={(kind) => onChangeKind(id, kind)} accessibilityLabel={`${item.childName}の種類`} />
      {draft.kind === 'mixed' && <Text style={[styles.hint, { color: colors.textMuted }]}>母乳のあとに、ミルクを足すとき</Text>}

      {draft.kind === 'breast' ? (
        <Text style={[styles.hint, { color: colors.textMuted }]}>母乳は、量を記録しません</Text>
      ) : (
        <>
          <Text style={[styles.label, { color: colors.text }]}>{draft.kind === 'mixed' ? '足したミルクの量' : '量'}</Text>
          <AmountStepper
            amount={draft.amount}
            accessibilityLabel={`${item.childName}の量(ml)`}
            onStep={(direction) => onStep(id, direction)}
            onStartRepeat={(direction) => onStartRepeat(id, direction)}
            onStopRepeat={onStopRepeat}
            onChangeText={(text) => onChangeText(id, text)}
          />
          <Text style={[styles.label, { color: colors.textMuted }]}>よく使う量</Text>
          <AmountChoices
            choices={frequentChoices(item.suggestions[draft.kind])}
            last={lastAmount(draft.kind, item.suggestions)}
            selected={draft.amount}
            onChoose={(amount) => onChoose(id, amount)}
          />
        </>
      )}
      {onDeleteItem ? (
        <Pressable accessibilityRole="button" onPress={() => onDeleteItem(id)} hitSlop={8} style={({ pressed }) => [styles.deleteItem, pressed && { opacity: 0.6 }]}>
          <Text style={[styles.deleteItemLabel, { color: colors.accent }]}>{item.childName}の記録だけ消す</Text>
        </Pressable>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  section: { gap: 12 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 14, height: 14, borderRadius: 7 },
  name: { fontSize: 18, fontWeight: '700' },
  hint: { fontSize: 13 },
  deleteItem: { alignSelf: 'flex-start', minHeight: sizes.minTouch, justifyContent: 'center' },
  deleteItemLabel: { fontSize: 14, fontWeight: '700' },
  label: { fontSize: 14, fontWeight: '700', marginTop: 4 },
});
