import type { FC } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { DateTimeField } from '@/components/DateTimeField';
import { fonts, sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { AMOUNT_MAX, AMOUNT_MIN, frequentChoices } from '@/lib/amount';
import type { FeedingKind } from '@/lib/api';
import { FEEDING_KINDS, KIND_LABELS } from '@/lib/feeding';

import type { EditorItem } from './hooks';

type Draft = { kind: FeedingKind; amount: number | null };

type Props = {
  title: string;
  items: EditorItem[];
  drafts: Record<string, Draft>;
  onChangeKind: (feedingId: string, kind: FeedingKind) => void;
  onStep: (feedingId: string, direction: 1 | -1) => void;
  onStartRepeat: (feedingId: string, direction: 1 | -1) => void;
  onStopRepeat: () => void;
  onChangeText: (feedingId: string, text: string) => void;
  onChoose: (feedingId: string, amount: number) => void;
  time: { value: Date; minimumDate: Date; maximumDate: Date; onChange: (value: Date) => void } | null;
  onSave: () => void;
  onDelete?: () => void;
  onClose: () => void;
};

export const AmountEditorPresenter: FC<Props> = ({ title, items, drafts, time, onSave, onDelete, onClose, ...handlers }) => {
  const { colors } = useTheme();

  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView edges={['bottom']} style={[styles.root, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
            {title}
          </Text>
          <Pressable accessibilityRole="button" onPress={onClose} hitSlop={8} style={styles.close}>
            <Text style={[styles.closeLabel, { color: colors.accent }]}>閉じる</Text>
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {time ? (
            <DateTimeField
              label="時刻"
              value={time.value}
              minimumDate={time.minimumDate}
              maximumDate={time.maximumDate}
              onChange={time.onChange}
            />
          ) : null}
          {items.map((item) => (
            <ChildSection key={item.feedingId} item={item} draft={drafts[item.feedingId]} showName={items.length > 1} {...handlers} />
          ))}
          {onDelete ? (
            <Pressable accessibilityRole="button" onPress={onDelete} style={({ pressed }) => [styles.delete, pressed && { opacity: 0.6 }]}>
              <Text style={[styles.deleteLabel, { color: colors.accent }]}>この記録を削除する</Text>
            </Pressable>
          ) : null}
        </ScrollView>
        <View style={styles.footer}>
          <Button label="保存する" onPress={onSave} />
        </View>
      </SafeAreaView>
    </Modal>
  );
};

type SectionProps = Omit<Props, 'title' | 'items' | 'drafts' | 'time' | 'onSave' | 'onDelete' | 'onClose'> & {
  item: EditorItem;
  draft: Draft;
  showName: boolean;
};

const ChildSection: FC<SectionProps> = ({ item, draft, showName, onChangeKind, onStep, onStartRepeat, onStopRepeat, onChangeText, onChoose }) => {
  const { colors, childColors } = useTheme();
  const id = item.feedingId;
  const amount = draft.amount;

  const stepper = (direction: 1 | -1) => {
    const disabled = direction === 1 ? amount !== null && amount >= AMOUNT_MAX : amount === null || amount <= AMOUNT_MIN;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={direction === 1 ? '10ml 増やす' : '10ml 減らす'}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => onStep(id, direction)}
        onLongPress={() => onStartRepeat(id, direction)}
        onPressOut={onStopRepeat}
        delayLongPress={350}
        style={({ pressed }) => [
          styles.stepper,
          { backgroundColor: colors.surface, borderColor: colors.border },
          disabled && styles.disabled,
          pressed && styles.pressed,
        ]}>
        <Text style={[styles.stepperLabel, { color: colors.accent }]}>{direction === 1 ? '+' : '−'}</Text>
      </Pressable>
    );
  };

  return (
    <View style={styles.section}>
      {showName && (
        <View style={styles.nameRow}>
          <View style={[styles.dot, { backgroundColor: childColors[item.color].fill }]} />
          <Text style={[styles.name, { color: colors.text }]}>{item.childName}</Text>
        </View>
      )}

      <View style={styles.kinds} accessibilityRole="radiogroup" accessibilityLabel={`${item.childName}の種類`}>
        {FEEDING_KINDS.map((kind) => {
          const selected = kind === draft.kind;
          return (
            <Pressable
              key={kind}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => onChangeKind(id, kind)}
              style={[
                styles.kind,
                selected ? { backgroundColor: colors.accent, borderColor: colors.accent } : { backgroundColor: colors.surface, borderColor: colors.border },
              ]}>
              <Text style={[styles.kindLabel, { color: selected ? colors.onAccent : colors.text }]}>{KIND_LABELS[kind]}</Text>
            </Pressable>
          );
        })}
      </View>
      {draft.kind === 'mixed' && <Text style={[styles.hint, { color: colors.textMuted }]}>母乳のあとに、ミルクを足すとき</Text>}

      {draft.kind === 'breast' ? (
        <Text style={[styles.hint, { color: colors.textMuted }]}>母乳は、量を記録しません</Text>
      ) : (
        <>
          <Text style={[styles.label, { color: colors.text }]}>{draft.kind === 'mixed' ? '足したミルクの量' : '量'}</Text>
          <View style={styles.amountRow}>
            {stepper(-1)}
            <View style={[styles.amountBox, { backgroundColor: colors.surface, borderColor: colors.focus }]}>
              <TextInput
                value={amount === null ? '' : String(amount)}
                onChangeText={(text) => onChangeText(id, text)}
                keyboardType="number-pad"
                placeholder="—"
                placeholderTextColor={colors.textMuted}
                maxLength={3}
                accessibilityLabel={`${item.childName}の量(ml)`}
                style={[styles.amountInput, { color: colors.text }]}
              />
              <Text style={[styles.unit, { color: colors.textMuted }]}>ml</Text>
            </View>
            {stepper(1)}
          </View>
          <Text style={[styles.label, { color: colors.textMuted }]}>よく使う量</Text>
          <View style={styles.chips}>
            {frequentChoices(item.suggestions[draft.kind]).map((choice) => {
              const selected = choice === amount;
              return (
                <Pressable
                  key={choice}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`${choice}ml`}
                  onPress={() => onChoose(id, choice)}
                  style={[
                    styles.chip,
                    selected ? { backgroundColor: colors.accentSoft, borderColor: colors.accent } : { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}>
                  <Text style={[styles.chipLabel, { color: colors.text }, selected && styles.bold]}>{choice}</Text>
                </Pressable>
              );
            })}
          </View>
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: sizes.gutter + 4,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: { flexShrink: 1, fontFamily: fonts.roundedBold, fontSize: 20 },
  close: { minHeight: sizes.minTouch, justifyContent: 'center' },
  closeLabel: { fontSize: 16, fontWeight: '700' },
  content: { padding: sizes.gutter + 4, gap: 28 },
  footer: { paddingHorizontal: sizes.gutter + 4, paddingTop: 8, paddingBottom: 8 },
  delete: { minHeight: sizes.button, alignItems: 'center', justifyContent: 'center' },
  deleteLabel: { fontSize: 16, fontWeight: '700' },
  section: { gap: 12 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 14, height: 14, borderRadius: 7 },
  name: { fontSize: 18, fontWeight: '700' },
  kinds: { flexDirection: 'row', gap: 8 },
  kind: { flex: 1, minHeight: sizes.button, borderRadius: sizes.radius.chip, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  kindLabel: { fontSize: 16, fontWeight: '700' },
  hint: { fontSize: 13 },
  label: { fontSize: 14, fontWeight: '700', marginTop: 4 },
  amountRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepper: {
    width: sizes.button + 8,
    height: sizes.button + 8,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperLabel: { fontFamily: fonts.roundedBold, fontSize: 30, lineHeight: 34 },
  disabled: { opacity: 0.35 },
  pressed: { transform: [{ scale: 0.95 }] },
  amountBox: {
    flex: 1,
    minHeight: sizes.button + 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderRadius: sizes.radius.input,
    borderWidth: 2,
  },
  amountInput: { minWidth: 72, textAlign: 'right', fontFamily: fonts.roundedBold, fontSize: 36, padding: 0 },
  unit: { fontSize: 16 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minWidth: 60, minHeight: sizes.minTouch, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  chipLabel: { fontFamily: fonts.roundedMedium, fontSize: 17 },
  bold: { fontWeight: '700' },
});
