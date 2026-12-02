import type { FC } from 'react';
import Svg, { Circle } from 'react-native-svg';

import type { ChildColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type AllFacesProps = { childColors: ChildColor[]; ring: string };

// 「全員」ボタンの、子どもの顔を重ねたアイコン。ふたりなら目も描く(3〜4人では小さくなるため描かない)
export const AllFacesPresenter: FC<AllFacesProps> = ({ childColors: colorsOfChildren, ring }) => {
  const { childColors } = useTheme();
  const width = 12 * colorsOfChildren.length + 10;
  const eyes = colorsOfChildren.length === 2;

  return (
    <Svg width={width} height={22} viewBox={`0 0 ${width} 22`} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {colorsOfChildren.map((color, index) => {
        const cx = 11 + index * 12;
        return [
          <Circle key={`face-${index}`} cx={cx} cy={11} r={10} fill={childColors[color].soft} stroke={ring} strokeWidth={1.5} />,
          eyes && <Circle key={`l-${index}`} cx={cx - 3} cy={10.5} r={1} fill="#4A3A35" />,
          eyes && <Circle key={`r-${index}`} cx={cx + 2.5} cy={10.5} r={1} fill="#4A3A35" />,
        ];
      })}
    </Svg>
  );
};
