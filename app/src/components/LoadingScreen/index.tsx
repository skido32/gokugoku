import type { FC } from 'react';

import { LoadingScreenPresenter, type LoadingScreenProps } from './presenter';

// 読み込み中の画面。見出しを渡せば、タブの画面と同じ枠で出す。渡さなければ、画面の真ん中に出す
export const LoadingScreen: FC<LoadingScreenProps> = (props) => <LoadingScreenPresenter {...props} />;
