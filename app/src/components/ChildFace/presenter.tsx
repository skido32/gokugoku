import type { FC } from 'react';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';

import type { ChildColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ChildFaceProps = { color: ChildColor; size?: number };

// 子どもの顔のアイコン。背景は子どもの色(淡い方)
export const ChildFacePresenter: FC<ChildFaceProps> = ({ color, size = 40 }) => {
  const { scheme, childColors } = useTheme();

  return (
    <Svg width={size} height={size} viewBox="0 0 40 40" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Circle cx={20} cy={20} r={20} fill={childColors[color].soft} />
      <Circle cx={20} cy={22} r={13} fill={scheme === 'dark' ? '#FBE4D6' : '#FFEBDF'} />
      <Path d="M17.5 10.5q2.5-5 5 -1.5" stroke="#6B4F45" strokeWidth={1.6} fill="none" strokeLinecap="round" />
      <Circle cx={15.5} cy={21} r={1.4} fill="#4A3A35" />
      <Circle cx={24.5} cy={21} r={1.4} fill="#4A3A35" />
      <Ellipse cx={12.8} cy={25} rx={2.2} ry={1.4} fill="#F4A3B5" />
      <Ellipse cx={27.2} cy={25} rx={2.2} ry={1.4} fill="#F4A3B5" />
      <Path d="M18 26q2 1.6 4 0" stroke="#4A3A35" strokeWidth={1.4} fill="none" strokeLinecap="round" />
    </Svg>
  );
};
