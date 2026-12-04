import type { FC } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { FeedingKind } from '@/lib/api';
import { FEEDING_KINDS, KIND_LABELS } from '@/lib/feeding';

const KIND_HINTS: Record<FeedingKind, string | null> = {
  formula: null,
  breast: null,
  mixed: '母乳のあとに、ミルクを足すとき',
};

export type KindPickerProps = {
  value: FeedingKind;
  onChange: (kind: FeedingKind) => void;
};

export const KindPickerPresenter: FC<KindPickerProps> = ({ value, onChange }) => {
  const { colors } = useTheme();

  return (
    <View style={styles.options} accessibilityRole="radiogroup">
      {FEEDING_KINDS.map((option) => {
        const selected = option === value;
        return (
          <Pressable
            key={option}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            onPress={() => onChange(option)}
            style={[styles.option, { backgroundColor: colors.surface, borderColor: selected ? colors.accent : colors.border }]}>
            <Text style={[styles.label, { color: selected ? colors.accent : colors.text }]}>{KIND_LABELS[option]}</Text>
            {KIND_HINTS[option] ? <Text style={[styles.hint, { color: colors.textMuted }]}>{KIND_HINTS[option]}</Text> : null}
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  options: { gap: 8 },
  option: { minHeight: sizes.button, borderRadius: sizes.radius.input, borderWidth: 2, paddingHorizontal: 16, paddingVertical: 10, justifyContent: 'center' },
  label: { fontSize: 17, fontWeight: '700' },
  hint: { fontSize: 12, marginTop: 2 },
});
