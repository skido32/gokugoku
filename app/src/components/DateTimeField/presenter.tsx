import DateTimePicker from '@react-native-community/datetimepicker';
import type { FC } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { fonts, sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import type { DateTimeMode } from './hooks';

type Props = {
  label: string;
  hint?: string;
  mode: DateTimeMode;
  minimumDate: Date;
  maximumDate: Date;
  date: string;
  time: string | null;
  open: () => void;
  sheet: { visible: boolean; draft: Date; onChangeDraft: (value: Date) => void; onDone: () => void; onCancel: () => void };
};

export const DateTimeFieldPresenter: FC<Props> = ({ label, hint, mode, minimumDate, maximumDate, date, time, open, sheet }) => {
  const { colors, scheme } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}、${time ? `${date} ${time}` : date}`}
        accessibilityHint="押すと変えられます"
        onPress={open}
        style={({ pressed }) => [styles.button, { backgroundColor: colors.surface, borderColor: colors.border }, pressed && { opacity: 0.6 }]}>
        <Text style={[styles.date, { color: colors.text }]}>
          {date}
          {time ? <Text style={styles.time}>{`  ${time}`}</Text> : null}
        </Text>
        <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
          {mode === 'date' ? (
            <Path d="M4 7.5A2.5 2.5 0 0 1 6.5 5h11A2.5 2.5 0 0 1 20 7.5v10a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5v-10ZM4 10h16M8.5 3v4M15.5 3v4" stroke={colors.accent} strokeWidth={2} strokeLinecap="round" />
          ) : (
            <>
              <Circle cx={12} cy={12} r={8.5} stroke={colors.accent} strokeWidth={2} />
              <Path d="M12 7.5V12l3 2" stroke={colors.accent} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
            </>
          )}
        </Svg>
      </Pressable>
      {hint ? <Text style={[styles.hint, { color: colors.textMuted }]}>{hint}</Text> : null}
      {/* iOS だけ。Android は、押したときに OS のダイアログを出す(hooks.ts) */}
      <Modal visible={sheet.visible} transparent animationType="fade" onRequestClose={sheet.onCancel}>
        <View style={styles.overlay}>
          <Pressable accessibilityLabel="閉じる" onPress={sheet.onCancel} style={[StyleSheet.absoluteFill, styles.backdrop]} />
          <View style={[styles.sheet, { backgroundColor: colors.surface, paddingBottom: insets.bottom }]}>
            <View style={[styles.sheetHeader, { borderBottomColor: colors.border }]}>
              <Pressable accessibilityRole="button" onPress={sheet.onCancel} hitSlop={8} style={styles.sheetAction}>
                <Text style={[styles.cancelLabel, { color: colors.textMuted }]}>キャンセル</Text>
              </Pressable>
              <Text accessibilityRole="header" style={[styles.sheetTitle, { color: colors.text }]}>
                {label}
              </Text>
              <Pressable accessibilityRole="button" onPress={sheet.onDone} hitSlop={8} style={[styles.sheetAction, styles.doneAction]}>
                <Text style={[styles.doneLabel, { color: colors.accent }]}>完了</Text>
              </Pressable>
            </View>
            <DateTimePicker
              accessibilityLabel={label}
              value={sheet.draft}
              mode={mode}
              display="spinner"
              locale="ja-JP"
              themeVariant={scheme}
              minimumDate={minimumDate}
              maximumDate={maximumDate}
              onValueChange={(_event, value) => sheet.onChangeDraft(value)}
              style={styles.picker}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  field: { gap: 8 },
  label: { fontSize: 14, fontWeight: '700' },
  button: {
    minHeight: sizes.button,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 16,
    borderRadius: sizes.radius.input,
    borderWidth: 1,
  },
  date: { flexShrink: 1, fontSize: 16 },
  time: { fontFamily: fonts.roundedBold, fontSize: 19 },
  hint: { fontSize: 12, lineHeight: 18 },
  overlay: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { backgroundColor: 'rgba(0, 0, 0, 0.35)' },
  sheet: { borderTopLeftRadius: sizes.radius.card, borderTopRightRadius: sizes.radius.card },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: sizes.gutter,
    paddingVertical: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sheetAction: { minWidth: 88, minHeight: sizes.minTouch, justifyContent: 'center' },
  doneAction: { alignItems: 'flex-end' },
  sheetTitle: { fontSize: 16, fontWeight: '700' },
  cancelLabel: { fontSize: 16, fontWeight: '600' },
  doneLabel: { fontSize: 16, fontWeight: '700' },
  picker: { alignSelf: 'center' },
});
