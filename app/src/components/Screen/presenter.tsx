import type { FC, ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { fonts, sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = { title: string; children?: ReactNode };

// タブの画面の枠。下端はタブバーの分だけ空ける(タブバーは画面の上に重なって出るため。iOS では、セーフエリアの下端にタブバーの高さが入る)
export const ScreenPresenter: FC<Props> = ({ title, children }) => {
  const { colors } = useTheme();

  return (
    <SafeAreaView edges={['top', 'bottom']} style={[styles.root, { backgroundColor: colors.background }]}>
      <Text accessibilityRole="header" maxFontSizeMultiplier={1.5} style={[styles.title, { color: colors.accent }]}>
        {title}
      </Text>
      <View style={styles.body}>{children}</View>
    </SafeAreaView>
  );
};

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
