import type { FC } from 'react';

import { BackButtonPresenter } from './presenter';

export const BackButton: FC<{ onPress: () => void }> = (props) => <BackButtonPresenter {...props} />;
