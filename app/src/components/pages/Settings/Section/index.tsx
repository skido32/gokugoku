import type { FC } from 'react';

import { SectionPresenter, type SectionProps } from './presenter';

// 見出しと、白い面にまとめた行
export const Section: FC<SectionProps> = (props) => <SectionPresenter {...props} />;
