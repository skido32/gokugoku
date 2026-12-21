import { fireEvent, render, screen } from '@testing-library/react-native';

import type { EditorItem } from '@/components/AmountEditor/hooks';
import { AmountEditorPresenter } from '@/components/AmountEditor/presenter';

const item = (feedingId: string, childName: string): EditorItem => ({
  feedingId,
  childName,
  color: 'blue',
  kind: 'formula',
  amountMl: null,
  suggestions: {},
});

function renderEditor(items: EditorItem[]) {
  const props = {
    title: '記録を直す',
    items,
    drafts: Object.fromEntries(items.map((entry) => [entry.feedingId, { kind: entry.kind, amount: entry.amountMl }])),
    time: null,
    onSave: jest.fn(),
    onDelete: jest.fn(),
    onDeleteItem: jest.fn(),
    onClose: jest.fn(),
    onChangeKind: jest.fn(),
    onStep: jest.fn(),
    onStartRepeat: jest.fn(),
    onStopRepeat: jest.fn(),
    onChangeText: jest.fn(),
    onChoose: jest.fn(),
  };
  return { props, view: render(<AmountEditorPresenter {...props} />) };
}

describe('AmountEditorPresenter', () => {
  it('ふたりの記録なら、子どもごとに「だけ消す」を出し、全員分の削除はそう書く', async () => {
    const { props, view } = renderEditor([item('f1', 'あお'), item('f2', 'もも')]);
    await view;

    await fireEvent.press(screen.getByRole('button', { name: 'ももの記録だけ消す' }));
    expect(props.onDeleteItem).toHaveBeenCalledWith('f2');
    expect(screen.getByRole('button', { name: 'この記録を削除する(ふたり分)' })).toBeTruthy();
  });

  it('1人の記録なら、「だけ消す」は出さない', async () => {
    const { view } = renderEditor([item('f1', 'あお')]);
    await view;

    expect(screen.queryByRole('button', { name: 'あおの記録だけ消す' })).toBeNull();
    expect(screen.getByRole('button', { name: 'この記録を削除する' })).toBeTruthy();
  });
});
