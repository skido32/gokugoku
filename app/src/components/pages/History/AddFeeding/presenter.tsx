import type { FC } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { Button } from '@/components/Button';
import { DateTimeField } from '@/components/DateTimeField';
import { fonts, sizes, type ChildColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  choices: { id: string; name: string; color: ChildColor; selected: boolean }[];
  onToggleChild: (id: string) => void;
  fedAt: Date;
  minimumDate: Date;
  maximumDate: Date;
  onChangeFedAt: (value: Date) => void;
  canSubmit: boolean;
  submitting: boolean;
  error: string | null;
  onSubmit: () => void;
  onClose: () => void;
};

export const AddFeedingPresenter: FC<Props> = ({
  choices,
  onToggleChild,
  fedAt,
  minimumDate,
  maximumDate,
  onChangeFedAt,
  canSubmit,
  submitting,
  error,
  onSubmit,
  onClose,
}) => {
  const { colors, childColors } = useTheme();

  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView edges={['bottom']} style={[styles.root, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
            記録を追加
          </Text>
          <Pressable accessibilityRole="button" onPress={onClose} hitSlop={8} style={styles.close}>
            <Text style={[styles.closeLabel, { color: colors.accent }]}>閉じる</Text>
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.text }]}>だれに</Text>
            <View style={styles.choices}>
              {choices.map((child) => {
                const { fill, onFill } = childColors[child.color];
                return (
                  <Pressable
                    key={child.id}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: child.selected }}
                    onPress={() => onToggleChild(child.id)}
                    style={[
                      styles.choice,
                      child.selected
                        ? { backgroundColor: fill, borderColor: fill }
                        : { backgroundColor: colors.surface, borderColor: colors.border },
                    ]}>
                    {child.selected ? (
                      <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                        <Path d="M5 12.5l4.5 4.5L19 7.5" stroke={onFill} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
                      </Svg>
                    ) : (
                      <View style={[styles.dot, { backgroundColor: fill }]} />
                    )}
                    <Text style={[styles.choiceLabel, { color: child.selected ? onFill : colors.text }]}>{child.name}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          <DateTimeField
            label="時刻"
            value={fedAt}
            minimumDate={minimumDate}
            maximumDate={maximumDate}
            hint="未来の時刻と、90日より前は選べません"
            onChange={onChangeFedAt}
          />
          <Text style={[styles.hint, { color: colors.textMuted }]}>
            いつもの種類で記録します。種類と量は、記録したあとに入れられます。
          </Text>
          {error ? (
            <Text style={[styles.error, { color: colors.accent }]} accessibilityLiveRegion="polite">
              {error}
            </Text>
          ) : null}
        </ScrollView>
        <View style={styles.footer}>
          <Button label="記録する" onPress={onSubmit} disabled={!canSubmit} loading={submitting} />
        </View>
      </SafeAreaView>
    </Modal>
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
  title: { fontFamily: fonts.roundedBold, fontSize: 20 },
  close: { minHeight: sizes.minTouch, justifyContent: 'center' },
  closeLabel: { fontSize: 16, fontWeight: '700' },
  content: { padding: sizes.gutter + 4, gap: 28 },
  field: { gap: 8 },
  label: { fontSize: 14, fontWeight: '700' },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: sizes.button,
    paddingHorizontal: 18,
    borderRadius: sizes.radius.input,
    borderWidth: 2,
  },
  dot: { width: 14, height: 14, borderRadius: 7 },
  choiceLabel: { fontSize: 17, fontWeight: '700' },
  hint: { fontSize: 13, lineHeight: 20 },
  error: { fontSize: 13, lineHeight: 20 },
  footer: { paddingHorizontal: sizes.gutter + 4, paddingTop: 8, paddingBottom: 8 },
});
