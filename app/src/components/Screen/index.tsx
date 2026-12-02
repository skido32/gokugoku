import type { FC, ReactNode } from 'react';

import { ScreenPresenter } from './presenter';

export type ScreenProps = {
  title: string;
  subtitle?: string; // 見出しの下の小さな文字
  titleIcon?: ReactNode; // 見出しの左
  headerRight?: ReactNode; // 見出しの右(画面の主な操作)
  background?: ReactNode; // 上部の飾り(画面の幅いっぱいに、後ろに描く)
  children?: ReactNode;
};

// 画面の外枠。見出しの書体と余白をそろえる
export const Screen: FC<ScreenProps> = (props) => <ScreenPresenter {...props} />;
