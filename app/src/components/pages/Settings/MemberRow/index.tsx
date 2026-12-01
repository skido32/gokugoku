import type { FC } from 'react';

import { MemberRowPresenter, type MemberRowProps } from './presenter';

// 家族のメンバー1人の行。自分なら「抜ける」、オーナーが見る他の人なら「外す」を出す
export const MemberRow: FC<MemberRowProps> = (props) => <MemberRowPresenter {...props} />;
