import type { FC } from 'react';

import { ConfirmPresenter, type ConfirmProps } from './presenter';

// 参加の確認(ui-brief.md 5.5)。家族名と、招待した人の呼び名を見せる
export const Confirm: FC<ConfirmProps> = (props) => <ConfirmPresenter {...props} />;

export type { ConfirmProps } from './presenter';
