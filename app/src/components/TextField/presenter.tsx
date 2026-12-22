import { useId, type FC, type ReactNode } from 'react';
import { StyleSheet, Text, TextInput, View, type ReturnKeyTypeOptions } from 'react-native';

import { sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type TextFieldProps = {
  label: string;
  hideLabel?: boolean; // 見出しを画面に出さない(読み上げには使う)。顔のアイコンなどで、何の欄か分かるとき
  labelAccessory?: ReactNode; // 見出しの左に置く印(子どもの色など)
  trailing?: ReactNode; // 入力欄の右に置くボタン(削除など)
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  help?: string;
  error?: string | null;
  maxLength: number; // 上限。超えたことを知らせるため、少し多めに受け付ける
  returnKeyType?: ReturnKeyTypeOptions;
  onSubmitEditing?: () => void;
  autoFocus?: boolean;
};

export const TextFieldPresenter: FC<TextFieldProps> = ({
  label,
  hideLabel = false,
  labelAccessory,
  trailing,
  value,
  onChangeText,
  placeholder,
  help,
  error,
  maxLength,
  returnKeyType = 'next',
  onSubmitEditing,
  autoFocus,
}) => {
  const { colors } = useTheme();
  const labelId = useId();
  const message = error ?? help;

  return (
    <View style={styles.field}>
      {hideLabel ? null : (
        <View style={styles.labelRow}>
          {labelAccessory}
          <Text nativeID={labelId} style={[styles.label, { color: colors.text }]}>
            {label}
          </Text>
        </View>
      )}
      <View style={styles.inputRow}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          accessibilityLabelledBy={hideLabel ? undefined : labelId}
          accessibilityLabel={label}
          maxLength={maxLength + 10}
          returnKeyType={returnKeyType}
          onSubmitEditing={onSubmitEditing}
          submitBehavior={returnKeyType === 'next' ? 'submit' : 'blurAndSubmit'}
          autoFocus={autoFocus}
          style={[
            styles.input,
            { backgroundColor: colors.surface, borderColor: error ? colors.accent : colors.border, color: colors.text },
          ]}
        />
        {trailing}
      </View>
      {message ? (
        <Text style={[styles.help, { color: error ? colors.accent : colors.textMuted }]} accessibilityLiveRegion="polite">
          {message}
        </Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  field: { gap: 8 },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { fontSize: 14, fontWeight: '700' },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: {
    flex: 1,
    minHeight: sizes.button,
    borderRadius: sizes.radius.input,
    borderWidth: 2,
    paddingHorizontal: 16,
    fontSize: 18,
  },
  help: { fontSize: 12, lineHeight: 18 },
});
