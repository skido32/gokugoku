import type { FC } from 'react';

import { MascotPresenter } from './presenter';

// マスコット(顔のついたミルクのしずく)
export const Mascot: FC<{ size?: number }> = (props) => <MascotPresenter {...props} />;
