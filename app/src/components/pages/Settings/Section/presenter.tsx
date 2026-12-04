import type { FC, ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { fonts, sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type SectionProps = { title: string; children: ReactNode };

export const SectionPresenter: FC<SectionProps> = ({ title, children }) => {
  const { colors } = useTheme();

  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.textMuted }]}>
        {title}
      </Text>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>{children}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  section: { gap: 8 },
  title: { fontFamily: fonts.roundedBold, fontSize: 15, paddingHorizontal: 4 },
  card: { borderRadius: sizes.radius.card, borderWidth: 1, overflow: 'hidden', paddingVertical: 4 },
});
