import type { FC } from 'react';

import { LinkRowPresenter, type LinkRowProps } from './presenter';

// 押すと次の画面に進む、または操作をする行(呼び名、引き継ぎ、ログアウト、削除)
export const LinkRow: FC<LinkRowProps> = (props) => <LinkRowPresenter {...props} />;
