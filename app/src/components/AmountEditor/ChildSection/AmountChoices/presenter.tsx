import type { FC } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fonts, sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type AmountChoicesProps = {
  choices: number[];
  selected: number | null;
  onChoose: (amount: number) => void;
};

export const AmountChoicesPresenter: FC<AmountChoicesProps> = ({ choices, selected, onChoose }) => {
  const { colors } = useTheme();

  return (
    <View style={styles.chips}>
      {choices.map((choice) => {
        const active = choice === selected;
        return (
          <Pressable
            key={choice}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            accessibilityLabel={`${choice}ml`}
            onPress={() => onChoose(choice)}
            style={[
              styles.chip,
              active ? { backgroundColor: colors.accentSoft, borderColor: colors.accent } : { backgroundColor: colors.surface, borderColor: colors.border },
            ]}>
            <Text style={[styles.label, { color: colors.text }, active && styles.bold]}>{choice}</Text>
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minWidth: 60, minHeight: sizes.minTouch, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: fonts.roundedMedium, fontSize: 17 },
  bold: { fontWeight: '700' },
});
