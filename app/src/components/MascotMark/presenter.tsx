import type { FC } from 'react';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';

import { useTheme } from '@/hooks/use-theme';

// 見出しの横に置く、小さなしずく。昼は目を開け(小さくても顔が分かるよう、点の目)、夜は眠そうに閉じる
export const MascotMarkPresenter: FC = () => {
  const { scheme } = useTheme();
  const night = scheme === 'dark';

  return (
    <Svg width={32} height={36} viewBox="0 0 28 32" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path
        d="M14 2C14 2 3 14 3 21a11 11 0 0 0 22 0C25 14 14 2 14 2z"
        fill={night ? '#FFF6F0' : '#FFFFFF'}
        stroke={night ? '#F2A7B8' : '#E07D95'}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      {night ? (
        <Path d="M8.8 20.8q1.5-1.4 3 0M16.2 20.8q1.5-1.4 3 0" stroke="#4A3A35" strokeWidth={1.3} fill="none" strokeLinecap="round" />
      ) : (
        <>
          <Circle cx={10.3} cy={20.5} r={1.4} fill="#4A3A35" />
          <Circle cx={17.7} cy={20.5} r={1.4} fill="#4A3A35" />
        </>
      )}
      <Ellipse cx={7.8} cy={24} rx={2} ry={1.3} fill="#F4A3B5" />
      <Ellipse cx={20.2} cy={24} rx={2} ry={1.3} fill="#F4A3B5" />
      <Path
        d={night ? 'M12.6 24.5q1.4 1 2.8 0' : 'M12.2 24q1.8 1.6 3.6 0'}
        stroke="#4A3A35"
        strokeWidth={night ? 1.3 : 1.4}
        fill="none"
        strokeLinecap="round"
      />
    </Svg>
  );
};
