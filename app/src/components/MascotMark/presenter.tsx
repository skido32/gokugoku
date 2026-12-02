import type { FC } from 'react';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';

// 見出しの横に置く、小さなしずく。小さくても顔が分かるよう、目は点にする(大きいマスコットは、閉じた目)。
// 色は昼・夜で変えない(白いしずくは、どちらの背景でも見える)
export const MascotMarkPresenter: FC = () => (
  <Svg width={32} height={36} viewBox="0 0 28 32" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    <Path d="M14 2C14 2 3 14 3 21a11 11 0 0 0 22 0C25 14 14 2 14 2z" fill="#FFFFFF" stroke="#E07D95" strokeWidth={2} strokeLinejoin="round" />
    <Circle cx={10.3} cy={20.5} r={1.4} fill="#4A3A35" />
    <Circle cx={17.7} cy={20.5} r={1.4} fill="#4A3A35" />
    <Ellipse cx={7.8} cy={24} rx={2} ry={1.3} fill="#F4A3B5" />
    <Ellipse cx={20.2} cy={24} rx={2} ry={1.3} fill="#F4A3B5" />
    <Path d="M12.2 24q1.8 1.6 3.6 0" stroke="#4A3A35" strokeWidth={1.4} fill="none" strokeLinecap="round" />
  </Svg>
);
