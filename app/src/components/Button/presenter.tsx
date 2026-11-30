import type { FC } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

import { sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: 'primary' | 'secondary'; // secondary は、白地に枠(主な操作の脇に置く)
};

export const ButtonPresenter: FC<ButtonProps> = ({ label, onPress, disabled = false, loading = false, variant = 'primary' }) => {
  const { colors } = useTheme();
  const inactive = disabled || loading;
  const secondary = variant === 'secondary';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        inactive
          ? { backgroundColor: colors.disabled }
          : secondary
            ? { backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.accent }
            : { backgroundColor: colors.accent, boxShadow: pressed ? 'none' : `0 4px 0 ${colors.accentShadow}` },
        pressed && (secondary ? styles.pressedSecondary : styles.pressed),
      ]}>
      {loading ? (
        <ActivityIndicator color={colors.onDisabled} />
      ) : (
        <Text style={[styles.label, { color: inactive ? colors.onDisabled : secondary ? colors.accent : colors.onAccent }]}>
          {label}
        </Text>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: {
    minHeight: 60,
    borderRadius: sizes.radius.button,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  pressed: { transform: [{ translateY: 4 }] },
  pressedSecondary: { opacity: 0.7 },
  label: { fontSize: 18, fontWeight: '700' },
});
