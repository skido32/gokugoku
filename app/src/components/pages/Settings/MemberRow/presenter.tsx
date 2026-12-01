import type { FC } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type MemberRowProps = {
  name: string;
  owner: boolean;
  me: boolean;
  canRemove: boolean;
  disabled: boolean;
  onRemove: () => void;
  onLeave: () => void;
};

export const MemberRowPresenter: FC<MemberRowProps> = ({ name, owner, me, canRemove, disabled, onRemove, onLeave }) => {
  const { colors } = useTheme();
  const action = me ? { label: '抜ける', onPress: onLeave } : canRemove ? { label: '外す', onPress: onRemove } : null;

  return (
    <View style={styles.row}>
      <View style={styles.texts}>
        <Text numberOfLines={1} style={[styles.name, { color: colors.text }]}>
          {name}
          {me ? <Text style={{ color: colors.textMuted }}>(あなた)</Text> : null}
        </Text>
        {owner ? (
          <Text style={[styles.badge, { color: colors.accent, borderColor: colors.accent }]}>オーナー</Text>
        ) : null}
      </View>
      {action ? (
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
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 16 },
  texts: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { flexShrink: 1, fontSize: 17, fontWeight: '700' },
  badge: { fontSize: 11, fontWeight: '700', borderWidth: 1, borderRadius: sizes.radius.chip, paddingHorizontal: 8, paddingVertical: 2 },
  action: { minHeight: sizes.minTouch, justifyContent: 'center', paddingHorizontal: 4 },
  pressed: { opacity: 0.6 },
  actionLabel: { fontSize: 15, fontWeight: '700' },
});
