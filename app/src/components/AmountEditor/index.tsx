import type { FC } from 'react';

import type { FeedingEdit } from '@/lib/home-view';

import { useAmountEditor, type EditorItem } from './hooks';
import { AmountEditorPresenter } from './presenter';

export type { EditorItem } from './hooks';

type Props = {
  title: string;
  items: EditorItem[];
  // 時刻も直すとき(履歴)。選べる範囲は、保持期間から今まで
  time?: { fedAt: string; minimumDate: Date; maximumDate: Date };
  onSave: (edits: Record<string, FeedingEdit>, fedAt: string | null) => void; // 時刻を変えていなければ null
  onDelete?: () => void;
  onDeleteItem?: (feedingId: string) => void; // 2人以上の記録で、1人分だけ消す(履歴)
  onClose: () => void;
};

// 量・種類の入力(下から出る画面)。開くたびに、呼ぶ側で key を変えて作り直す
export const AmountEditor: FC<Props> = ({ title, items, time, onSave, onDelete, onDeleteItem, onClose }) => {
  const { edits, changedFedAt, fedAt, onChangeFedAt, ...editor } = useAmountEditor(items, time?.fedAt);
  return (
    <AmountEditorPresenter
      title={title}
      items={items}
      {...editor}
      time={time && fedAt ? { value: fedAt, minimumDate: time.minimumDate, maximumDate: time.maximumDate, onChange: onChangeFedAt } : null}
      onSave={() => onSave(edits(), changedFedAt())}
      onDelete={onDelete}
      onDeleteItem={onDeleteItem}
      onClose={onClose}
    />
  );
};
