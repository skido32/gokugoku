import type { FC } from 'react';

import { AllFacesPresenter, type AllFacesProps } from './presenter';

export const AllFaces: FC<AllFacesProps> = (props) => <AllFacesPresenter {...props} />;
