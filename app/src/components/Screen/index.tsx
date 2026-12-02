import type { FC, ReactNode } from 'react';

import { ScreenPresenter } from './presenter';

type Props = { title: string; titleIcon?: ReactNode; children?: ReactNode };

// 画面の外枠。見出しの書体と余白をそろえる
export const Screen: FC<Props> = (props) => <ScreenPresenter {...props} />;
