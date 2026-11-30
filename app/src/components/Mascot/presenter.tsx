import type { FC } from 'react';
import Svg, { Ellipse, Path } from 'react-native-svg';

// 色は昼・夜で変えない(白いしずくは、どちらの背景でも見える)
export const MascotPresenter: FC<{ size?: number }> = ({ size = 90 }) => (
  <Svg width={size} height={(size * 116) / 90} viewBox="0 0 90 116" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    <Path d="M45 4C45 4 8 46 8 72a37 37 0 0 0 74 0C82 46 45 4 45 4z" fill="#FFFFFF" stroke="#E07D95" strokeWidth={4} strokeLinejoin="round" />
    <Path d="M30 70q4-4.5 8 0M52 70q4-4.5 8 0" stroke="#4A3A35" strokeWidth={3} fill="none" strokeLinecap="round" />
    <Ellipse cx={25} cy={80} rx={6} ry={4} fill="#F4A3B5" />
    <Ellipse cx={65} cy={80} rx={6} ry={4} fill="#F4A3B5" />
    <Path d="M39 82q6 6 12 0" stroke="#4A3A35" strokeWidth={3} fill="none" strokeLinecap="round" />
  </Svg>
);
