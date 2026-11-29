import { Fragment, useRef, type ComponentRef, type FC } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type CodeInputProps = {
  value: string; // 正規化済み(大文字、英数字だけ)
  length: number;
  onChangeText: (text: string) => void;
  accessibilityLabel: string;
  autoFocus?: boolean;
};

const GROUP = 4;

// 見えない入力欄の上に、1文字ずつの枠を重ねる。枠を押すと入力欄に移る
export const CodeInputPresenter: FC<CodeInputProps> = ({ value, length, onChangeText, accessibilityLabel, autoFocus }) => {
  const { colors } = useTheme();
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const compact = length > 8;

  return (
    <Pressable onPress={() => input.current?.focus()} accessible={false}>
      <View style={styles.row}>
        {Array.from({ length }, (_, index) => {
          const active = index === Math.min(value.length, length - 1);
          return (
            <Fragment key={index}>
              {index > 0 && index % GROUP === 0 && <View style={[styles.separator, { backgroundColor: colors.textMuted }]} />}
              <View
                style={[
                  styles.box,
                  compact && styles.compact,
                  { backgroundColor: colors.surface, borderColor: active ? colors.focus : colors.border },
                  active && styles.activeBox,
                ]}>
                <Text style={[styles.char, compact && styles.compactChar, { color: colors.text }]}>{value[index] ?? ''}</Text>
              </View>
            </Fragment>
          );
        })}
      </View>
      <TextInput
        ref={input}
        value={value}
        onChangeText={onChangeText}
        maxLength={length + 4} // 区切りの記号ごと貼り付けても受け取れるように
        autoCapitalize="characters"
        autoCorrect={false}
        autoComplete="off"
        autoFocus={autoFocus}
        keyboardType="ascii-capable"
        accessibilityLabel={accessibilityLabel}
        style={styles.hidden}
        caretHidden
      />
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  box: { width: 36, height: 52, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  compact: { width: 23, height: 44, borderRadius: 9 },
  activeBox: { borderWidth: 2 },
  char: { fontFamily: fonts.roundedBold, fontSize: 24 },
  compactChar: { fontSize: 18 },
  separator: { width: 8, height: 2 },
  hidden: { position: 'absolute', opacity: 0, width: 1, height: 1 },
});
