import type { FC } from 'react';

import { TransferLinkPresenter } from './presenter';

// 「機種変更で引き継ぐ方はこちら」。初回ガイドの最初の画面と、はじめかたの画面に置く(ui-brief.md 5.2)
export const TransferLink: FC<{ onPress: () => void }> = (props) => <TransferLinkPresenter {...props} />;
