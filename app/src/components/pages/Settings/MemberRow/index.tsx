import type { FC } from 'react';

import { MemberRowPresenter, type MemberRowProps } from './presenter';

// 家族のメンバー1人の行。自分なら「抜ける」、ほかの人なら「外す」と、最後に使った日を出す(F-FAM-6)
export const MemberRow: FC<MemberRowProps> = (props) => <MemberRowPresenter {...props} />;
