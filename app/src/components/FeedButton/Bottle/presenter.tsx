import type { FC } from 'react';
import Svg, { Path, Rect } from 'react-native-svg';

export type BottleProps = { color: string; size: number };

export const BottlePresenter: FC<BottleProps> = ({ color, size }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M9.5 2.5h5l-.6 3h-3.8z" />
    <Path d="M8 5.5h8v2.5H8z" />
    <Rect x={7} y={8} width={10} height={13.5} rx={3} />
    <Path d="M10 12.5h2M10 16h2" />
  </Svg>
);
