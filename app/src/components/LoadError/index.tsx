import type { FC } from 'react';

import { LoadErrorPresenter } from './presenter';

// 起動時に自分の情報を取れなかったとき(圏外など)
export const LoadError: FC<{ onRetry: () => void }> = (props) => <LoadErrorPresenter {...props} />;
