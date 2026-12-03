import type { FC, ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

export type FieldProps = { label: string; help?: string; children: ReactNode };

export const FieldPresenter: FC<FieldProps> = ({ label, help, children }) => {
  const { colors } = useTheme();

  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      {children}
      {help ? <Text style={[styles.help, { color: colors.textMuted }]}>{help}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  field: { gap: 8 },
  label: { fontSize: 14, fontWeight: '700' },
  help: { fontSize: 12, lineHeight: 18 },
});
