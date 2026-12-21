import type { FC } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type MemberRowProps = {
  name: string;
  me: boolean;
  lastUsed: string | null;
  disabled: boolean;
  onRemove: () => void;
  onLeave: () => void;
};

export const MemberRowPresenter: FC<MemberRowProps> = ({ name, me, lastUsed, disabled, onRemove, onLeave }) => {
  const { colors } = useTheme();
  const action = me ? { label: '抜ける', onPress: onLeave } : { label: '外す', onPress: onRemove };

  return (
    <View style={styles.row}>
      <View style={styles.texts}>
        <Text numberOfLines={1} style={[styles.name, { color: colors.text }]}>
          {name}
          {me ? <Text style={{ color: colors.textMuted }}>(あなた)</Text> : null}
        </Text>
        {lastUsed ? <Text style={[styles.lastUsed, { color: colors.textMuted }]}>{lastUsed}</Text> : null}
      </View>
      <Pressable
          accessibilityRole="button"
          accessibilityLabel={me ? '家族から抜ける' : `${name}さんを外す`}
          accessibilityState={{ disabled }}
          disabled={disabled}
          hitSlop={8}
          onPress={action.onPress}
          style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
          <Text style={[styles.actionLabel, { color: disabled ? colors.textMuted : colors.accent }]}>{action.label}</Text>
        </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 16 },
  texts: { flex: 1, gap: 2 },
  name: { flexShrink: 1, fontSize: 17, fontWeight: '700' },
  lastUsed: { fontSize: 12 },
  action: { minHeight: sizes.minTouch, justifyContent: 'center', paddingHorizontal: 4 },
  pressed: { opacity: 0.6 },
  actionLabel: { fontSize: 15, fontWeight: '700' },
});
