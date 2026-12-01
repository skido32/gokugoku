import type { FC } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

export type SwitchRowProps = {
  label: string;
  help: string;
  value: boolean;
  onChange: (value: boolean) => void;
};

export const SwitchRowPresenter: FC<SwitchRowProps> = ({ label, help, value, onChange }) => {
  const { colors } = useTheme();

  return (
    <View style={styles.row}>
      <View style={styles.texts}>
        <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
        <Text style={[styles.help, { color: colors.textMuted }]}>{help}</Text>
      </View>
      <Switch
        accessibilityLabel={label}
        accessibilityHint={help}
        value={value}
        onValueChange={onChange}
        trackColor={{ true: colors.accent, false: colors.disabled }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingHorizontal: 16, paddingVertical: 10 },
  texts: { flex: 1, gap: 2 },
  label: { fontSize: 16, fontWeight: '700' },
  help: { fontSize: 12, lineHeight: 18 },
});
