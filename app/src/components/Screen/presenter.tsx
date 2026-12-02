import type { FC } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { fonts, sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import type { ScreenProps } from './index';

// タブの画面の枠。下端はタブバーの分だけ空ける(タブバーは画面の上に重なって出るため。iOS では、セーフエリアの下端にタブバーの高さが入る)
export const ScreenPresenter: FC<ScreenProps> = ({ title, subtitle, titleIcon, headerRight, background, children }) => {
  const { colors } = useTheme();

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {background && <View style={styles.background}>{background}</View>}
      <SafeAreaView edges={['top', 'bottom']} style={styles.root}>
        <View style={styles.header}>
          {titleIcon}
          <View style={styles.titles}>
            <Text accessibilityRole="header" maxFontSizeMultiplier={1.5} style={[styles.title, { color: colors.accent }]}>
              {title}
            </Text>
            {subtitle ? (
              <Text numberOfLines={1} maxFontSizeMultiplier={1.5} style={[styles.subtitle, { color: colors.textMuted }]}>
                {subtitle}
              </Text>
            ) : null}
          </View>
          {headerRight ? <View style={styles.headerRight}>{headerRight}</View> : null}
        </View>
        <View style={styles.body}>{children}</View>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  background: { ...StyleSheet.absoluteFill, bottom: undefined },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: sizes.gutter + 4, paddingVertical: 16 },
  titles: { flexShrink: 1, flexGrow: 1 },
  headerRight: { marginLeft: 'auto' },
  title: { fontFamily: fonts.roundedBold, fontSize: 22, letterSpacing: 1.3 },
  subtitle: { fontSize: 12 },
  body: { flex: 1, paddingHorizontal: sizes.gutter },
});
