import { useColorScheme } from 'react-native';

import { childPalette, palette, type Scheme } from '@/constants/theme';

// 端末の設定(ライト / ダーク)に合わせた色を返す
export function useTheme() {
  const scheme: Scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  return { scheme, colors: palette[scheme], childColors: childPalette[scheme] };
}
