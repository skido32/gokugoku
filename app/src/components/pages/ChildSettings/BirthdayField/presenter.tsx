import type { FC } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { DateTimeField } from '@/components/DateTimeField';
import { sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Field } from '../Field';

const LABEL = '生年月日(任意)';

export type BirthdayFieldProps = {
  value: Date | null;
  range: { minimumDate: Date; maximumDate: Date };
  onChange: (date: Date | null) => void;
};

export const BirthdayFieldPresenter: FC<BirthdayFieldProps> = ({ value, range, onChange }) => {
  const { colors } = useTheme();

  if (value) {
    return (
      <View style={styles.row}>
        <View style={styles.field}>
          <DateTimeField label={LABEL} mode="date" value={value} {...range} onChange={onChange} />
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="生年月日を消す" onPress={() => onChange(null)} style={styles.clear}>
          <Text style={[styles.clearLabel, { color: colors.textMuted }]}>消す</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <Field label={LABEL}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="生年月日を入れる"
        onPress={() => onChange(range.maximumDate)}
        style={[styles.add, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.addLabel, { color: colors.accent }]}>入れる</Text>
      </Pressable>
    </Field>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  field: { flex: 1 },
  clear: { minHeight: sizes.minTouch, justifyContent: 'center', paddingHorizontal: 8 },
  clearLabel: { fontSize: 14, fontWeight: '700' },
  add: { alignSelf: 'flex-start', minHeight: sizes.minTouch, justifyContent: 'center', paddingHorizontal: 20, borderRadius: sizes.radius.input, borderWidth: 2 },
  addLabel: { fontSize: 16, fontWeight: '700' },
});
