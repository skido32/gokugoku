import type { FC } from 'react';

import { IdleNoticePresenter, type IdleNoticeProps } from './presenter';

// 操作がなく、パートナーの記録の取り込みを止めている間の知らせ(design.md 4.4)
export const IdleNotice: FC<IdleNoticeProps> = (props) => <IdleNoticePresenter {...props} />;
