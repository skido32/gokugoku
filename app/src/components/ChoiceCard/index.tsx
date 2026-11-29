import type { FC } from 'react';

import { ChoiceCardPresenter, type ChoiceCardProps } from './presenter';

// 大きな選択肢(家族をつくる / 招待コードで参加)
export const ChoiceCard: FC<ChoiceCardProps> = (props) => <ChoiceCardPresenter {...props} />;
