import type { FC } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export const TransferLinkPresenter: FC<{ onPress: () => void }> = ({ onPress }) => {
  const { colors } = useTheme();

  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.link}>
      <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
        <Rect x={7} y={2.5} width={10} height={19} rx={2.5} stroke={colors.accent} strokeWidth={1.8} />
        <Path d="M11 18.5h2" stroke={colors.accent} strokeWidth={1.8} strokeLinecap="round" />
      </Svg>
      <Text style={[styles.label, { color: colors.accent }]}>機種変更で引き継ぐ方はこちら</Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  link: { alignSelf: 'center', minHeight: sizes.minTouch, flexDirection: 'row', alignItems: 'center', gap: 6 },
  label: { fontSize: 14, fontWeight: '500' },
});
