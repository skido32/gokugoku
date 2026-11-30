import type { FC, ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '@/hooks/use-theme';

export type ChoiceCardProps = {
  title: string;
  description: string;
  icon: ReactNode;
  highlighted?: boolean; // おすすめの選択肢を枠で目立たせる
  onPress: () => void;
};

export const ChoiceCardPresenter: FC<ChoiceCardProps> = ({ title, description, icon, highlighted = false, onPress }) => {
  const { colors } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={description}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: colors.surface, boxShadow: '0 4px 14px rgba(168, 110, 90, 0.12)' },
        highlighted && { borderWidth: 2, borderColor: colors.focus },
        pressed && styles.pressed,
      ]}>
      {icon}
      <View style={styles.texts}>
        <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
        <Text style={[styles.description, { color: colors.textMuted }]}>{description}</Text>
      </View>
      <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
        <Path d="M9 6l6 6-6 6" stroke={colors.accent} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 120, padding: 18, borderRadius: 26 },
  pressed: { opacity: 0.85 },
  texts: { flex: 1, gap: 4 },
  title: { fontSize: 18, fontWeight: '700' },
  description: { fontSize: 13, lineHeight: 20 },
});
