import type { FC } from 'react';

import { ChildFacePresenter, type ChildFaceProps } from './presenter';

// 子どもの顔のアイコン(ui-brief.md 2)
export const ChildFace: FC<ChildFaceProps> = (props) => <ChildFacePresenter {...props} />;
