import type { FC } from 'react';

import { AmountEditor } from '@/components/AmountEditor';
import { LoadError } from '@/components/LoadError';
import { LoadingScreen } from '@/components/LoadingScreen';

import { AddFeeding } from './AddFeeding';
import { useHistory } from './hooks';
import { HistoryPresenter } from './presenter';

export const History: FC = () => {
  const { status, onRetry, editor, onCloseEditor, onSaveEditor, onDelete, onDeleteItem, add, onCreated, onCloseAdd, ...props } = useHistory();

  if (status === 'loading') return <LoadingScreen title="履歴" />;
  if (status === 'error') return <LoadError onRetry={onRetry} />;

  return (
    <>
      <HistoryPresenter {...props} />
      {editor ? (
        <AmountEditor
          key={editor.key}
          title={editor.title}
          items={editor.items}
          time={editor.time}
          onSave={onSaveEditor}
          onDelete={onDelete}
          onDeleteItem={onDeleteItem}
          onClose={onCloseEditor}
        />
      ) : null}
      {add ? <AddFeeding key={add.key} childOptions={add.childOptions} initialChildIds={add.initialChildIds} now={add.now} onCreated={onCreated} onClose={onCloseAdd} /> : null}
    </>
  );
};
