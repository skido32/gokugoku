import { useColorScheme } from 'react-native';

import { childPalette, palette, type Scheme } from '@/constants/theme';

// 昼・夜の配色に合わせた色を返す。端末の設定に、夜の時間帯の切り替え(useNightScheme)を重ねたもの
export function useTheme() {
  const scheme: Scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  return { scheme, colors: palette[scheme], childColors: childPalette[scheme] };
}
