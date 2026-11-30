import type { FC } from 'react';

import type { FeedingEdit } from '@/lib/home-view';

import { useAmountEditor, type EditorItem } from './hooks';
import { AmountEditorPresenter } from './presenter';

export type { EditorItem } from './hooks';

type Props = {
  title: string;
  items: EditorItem[];
  onSave: (edits: Record<string, FeedingEdit>) => void;
  onClose: () => void;
};

// 量・種類の入力(下から出る画面)。開くたびに、呼ぶ側で key を変えて作り直す
export const AmountEditor: FC<Props> = ({ title, items, onSave, onClose }) => {
  const { edits, ...editor } = useAmountEditor(items);
  return <AmountEditorPresenter title={title} items={items} {...editor} onSave={() => onSave(edits())} onClose={onClose} />;
};
