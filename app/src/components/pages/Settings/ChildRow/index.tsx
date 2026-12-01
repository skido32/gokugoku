import type { FC } from 'react';

import { ChildRowPresenter, type ChildRowProps } from './presenter';

// 子ども1人の行。押すと、名前・色・並び順・いつもの種類を変える画面を開く
export const ChildRow: FC<ChildRowProps> = (props) => <ChildRowPresenter {...props} />;
