import { fireEvent, render, screen } from '@testing-library/react-native';

import { AmountChoicesPresenter } from '@/components/AmountEditor/ChildSection/AmountChoices/presenter';

describe('AmountChoicesPresenter', () => {
  it('前回の量に「前回」と印を付け、押すとその量を選ぶ', async () => {
    const onChoose = jest.fn();
    await render(<AmountChoicesPresenter choices={[100, 120, 140]} last={120} selected={null} onChoose={onChoose} />);

    expect(screen.getAllByText('前回')).toHaveLength(1);
    await fireEvent.press(screen.getByLabelText('120ml、前回の量'));
    expect(onChoose).toHaveBeenCalledWith(120);
  });

  it('前回の量がなければ、印を付けない', async () => {
    await render(<AmountChoicesPresenter choices={[20, 40]} last={null} selected={null} onChoose={jest.fn()} />);

    expect(screen.queryByText('前回')).toBeNull();
  });
});
