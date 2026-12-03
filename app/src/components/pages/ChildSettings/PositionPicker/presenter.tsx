import type { FC } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fonts, sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type PositionPickerProps = {
  value: number;
  count: number;
  onChange: (position: number) => void;
};

export const PositionPickerPresenter: FC<PositionPickerProps> = ({ value, count, onChange }) => {
  const { colors } = useTheme();

  return (
    <View style={styles.positions} accessibilityRole="radiogroup">
      {Array.from({ length: count }, (_, index) => {
        const selected = index === value;
        return (
          <Pressable
            key={index}
            accessibilityRole="radio"
            accessibilityLabel={`${index + 1}番目`}
            accessibilityState={{ selected }}
            onPress={() => onChange(index)}
            style={[
              styles.position,
              selected
                ? { backgroundColor: colors.accent, borderColor: colors.accent }
                : { backgroundColor: colors.surface, borderColor: colors.border },
            ]}>
            <Text style={[styles.label, { color: selected ? colors.onAccent : colors.text }]}>{index + 1}</Text>
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  positions: { flexDirection: 'row', gap: 8 },
  position: {
    width: sizes.button,
    height: sizes.button,
    borderRadius: sizes.radius.input,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontFamily: fonts.roundedBold, fontSize: 20 },
});
