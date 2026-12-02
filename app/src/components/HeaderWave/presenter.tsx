import type { FC } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { useTheme } from '@/hooks/use-theme';

const WAVE_HEIGHT = 110; // 見出しの下まで(ステータスバーの分は、別に足す)

// 見出しの後ろの、ピンクの波。水玉とキラキラは、ステータスバーにかからないよう、見出しの高さに置く
export const HeaderWavePresenter: FC = () => {
  const { colors } = useTheme();
  const { top } = useSafeAreaInsets();

  return (
    <View>
      <Svg width="100%" height={top + WAVE_HEIGHT} viewBox="0 0 390 150" preserveAspectRatio="none">
        <Path d="M0 0H390V104C330 132 270 92 196 112C122 132 62 100 0 120Z" fill={colors.accentSoft} />
      </Svg>
      <Svg width="100%" height={WAVE_HEIGHT} viewBox="0 0 390 110" preserveAspectRatio="none" style={[styles.sparkles, { top }]}>
        <Circle cx={330} cy={14} r={3} fill="#F4B8C6" />
        <Circle cx={352} cy={36} r={2} fill="#F4B8C6" />
        <Path d="M300 38l2 4 4 2-4 2-2 4-2-4-4-2 4-2z" fill="#FFFFFF" />
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  sparkles: { position: 'absolute', left: 0 },
});
