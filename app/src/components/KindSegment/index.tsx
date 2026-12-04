import type { FC } from "react";

import { KindSegmentPresenter, type KindSegmentProps } from "./presenter";

// 授乳の種類(ミルク・母乳・混合)を、横に並べて1つ選ぶ
export const KindSegment: FC<KindSegmentProps> = (props) => (
  <KindSegmentPresenter {...props} />
);
