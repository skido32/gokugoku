import type { FC } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { fonts, sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { AMOUNT_MAX, AMOUNT_MIN } from '@/lib/amount';

export type AmountStepperProps = {
  amount: number | null;
  accessibilityLabel: string;
  onStep: (direction: 1 | -1) => void;
  onStartRepeat: (direction: 1 | -1) => void;
  onStopRepeat: () => void;
  onChangeText: (text: string) => void;
};

export const AmountStepperPresenter: FC<AmountStepperProps> = ({
  amount,
  accessibilityLabel,
  onStep,
  onStartRepeat,
  onStopRepeat,
  onChangeText,
}) => {
  const { colors } = useTheme();

  const stepper = (direction: 1 | -1) => {
    const disabled = direction === 1 ? amount !== null && amount >= AMOUNT_MAX : amount === null || amount <= AMOUNT_MIN;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={direction === 1 ? '10ml 増やす' : '10ml 減らす'}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => onStep(direction)}
        onLongPress={() => onStartRepeat(direction)}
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
    <View style={styles.row}>
      {stepper(-1)}
      <View style={[styles.box, { backgroundColor: colors.surface, borderColor: colors.focus }]}>
        <TextInput
          value={amount === null ? '' : String(amount)}
          onChangeText={onChangeText}
          keyboardType="number-pad"
          placeholder="—"
          placeholderTextColor={colors.textMuted}
          maxLength={3}
          accessibilityLabel={accessibilityLabel}
          style={[styles.input, { color: colors.text }]}
        />
        <Text style={[styles.unit, { color: colors.textMuted }]}>ml</Text>
      </View>
      {stepper(1)}
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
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
  box: {
    flex: 1,
    minHeight: sizes.button + 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderRadius: sizes.radius.input,
    borderWidth: 2,
  },
  input: { minWidth: 72, textAlign: 'right', fontFamily: fonts.roundedBold, fontSize: 36, padding: 0 },
  unit: { fontSize: 16 },
});
