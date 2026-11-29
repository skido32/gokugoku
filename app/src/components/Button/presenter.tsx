import type { FC } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

import { sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
};

export const ButtonPresenter: FC<ButtonProps> = ({ label, onPress, disabled = false, loading = false }) => {
  const { colors } = useTheme();
  const inactive = disabled || loading;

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
          : { backgroundColor: colors.accent, boxShadow: pressed ? 'none' : `0 4px 0 ${colors.accentShadow}` },
        pressed && styles.pressed,
      ]}>
      {loading ? (
        <ActivityIndicator color={colors.onDisabled} />
      ) : (
        <Text style={[styles.label, { color: inactive ? colors.onDisabled : colors.onAccent }]}>{label}</Text>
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
  label: { fontSize: 18, fontWeight: '700' },
});
