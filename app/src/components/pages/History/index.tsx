import type { FC } from 'react';

import { AmountEditor } from '@/components/AmountEditor';
import { LoadError } from '@/components/LoadError';

import { AddFeeding } from './AddFeeding';
import { useHistory } from './hooks';
import { HistoryLoading, HistoryPresenter } from './presenter';

export const History: FC = () => {
  const { status, onRetry, editor, onCloseEditor, onSaveEditor, onDelete, add, onCreated, onCloseAdd, ...props } = useHistory();

  if (status === 'loading') return <HistoryLoading />;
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
          onClose={onCloseEditor}
        />
      ) : null}
      {add ? <AddFeeding key={add.key} childOptions={add.childOptions} now={add.now} onCreated={onCreated} onClose={onCloseAdd} /> : null}
    </>
  );
};
