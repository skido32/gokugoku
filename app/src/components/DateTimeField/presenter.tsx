import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import type { FC } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type DateTimeFieldProps = {
  label: string;
  value: Date;
  minimumDate: Date;
  maximumDate: Date;
  onChange: (value: Date) => void;
};

const pad = (value: number) => String(value).padStart(2, '0');

export const DateTimeFieldPresenter: FC<DateTimeFieldProps> = ({ label, value, minimumDate, maximumDate, onChange }) => {
  const { colors, scheme } = useTheme();

  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      {Platform.OS === 'ios' ? (
        <View style={styles.ios}>
          <DateTimePicker
            accessibilityLabel={label}
            value={value}
            mode="datetime"
            display="compact"
            locale="ja-JP"
            themeVariant={scheme}
            accentColor={colors.accent}
            minimumDate={minimumDate}
            maximumDate={maximumDate}
            onValueChange={(_event, date) => onChange(date)}
          />
        </View>
      ) : (
        // Android は、日付と時刻を別のダイアログで選ぶ
        <View style={styles.android}>
          {(['date', 'time'] as const).map((mode) => (
            <Pressable
              key={mode}
              accessibilityRole="button"
              onPress={() =>
                DateTimePickerAndroid.open({
                  value,
                  mode,
                  is24Hour: true,
                  minimumDate,
                  maximumDate,
                  onValueChange: (_event, date) => onChange(date),
                })
              }
              style={[styles.chip, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.chipLabel, { color: colors.text }]}>
                {mode === 'date'
                  ? `${value.getMonth() + 1}月${value.getDate()}日`
                  : `${value.getHours()}:${pad(value.getMinutes())}`}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  field: { gap: 8 },
  label: { fontSize: 14, fontWeight: '700' },
  ios: { alignItems: 'flex-start' },
  android: { flexDirection: 'row', gap: 8 },
  chip: { minHeight: sizes.minTouch, justifyContent: 'center', paddingHorizontal: 16, borderRadius: sizes.radius.input, borderWidth: 2 },
  chipLabel: { fontSize: 17, fontWeight: '700' },
});
