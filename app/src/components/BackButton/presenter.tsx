import type { FC } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export const BackButtonPresenter: FC<{ onPress: () => void }> = ({ onPress }) => {
  const { colors } = useTheme();

  return (
    <Pressable accessibilityRole="button" accessibilityLabel="戻る" hitSlop={8} onPress={onPress} style={styles.button}>
      <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
        <Path d="M15 6l-6 6 6 6" stroke={colors.text} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: {
    width: sizes.minTouch,
    height: sizes.minTouch,
    marginLeft: -8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
