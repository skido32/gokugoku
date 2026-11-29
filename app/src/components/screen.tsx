import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { fonts, sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

// 画面の外枠。上部の帯の色と見出しをそろえる
export function Screen({ title, children }: { title: string; children?: ReactNode }) {
  const { colors } = useTheme();

  return (
    <SafeAreaView edges={['top']} style={[styles.root, { backgroundColor: colors.background }]}>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.accent }]}>
        {title}
      </Text>
      <View style={styles.body}>{children}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  title: {
    fontFamily: fonts.roundedBold,
    fontSize: 22,
    letterSpacing: 1.3,
    paddingHorizontal: sizes.gutter + 4,
    paddingVertical: 16,
  },
  body: { flex: 1, paddingHorizontal: sizes.gutter },
});
