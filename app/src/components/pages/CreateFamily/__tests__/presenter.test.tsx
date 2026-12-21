import { fireEvent, render, screen } from '@testing-library/react-native';

import { CreateFamilyPresenter } from '@/components/pages/CreateFamily/presenter';

function renderCreateFamily() {
  const props = {
    familyName: '',
    onChangeFamilyName: jest.fn(),
    familyNameError: null,
    childFields: [
      { key: 0, name: 'あお', kind: 'formula' as const, color: 'blue' as const, error: null },
      { key: 1, name: '', kind: 'formula' as const, color: 'pink' as const, error: null },
    ],
    onChangeChildName: jest.fn(),
    onChangeChildKind: jest.fn(),
    canAddChild: true,
    onAddChild: jest.fn(),
    canRemoveChild: true,
    onRemoveChild: jest.fn(),
    error: null,
    canSubmit: false,
    submitting: false,
    onSubmit: jest.fn(),
    onBack: jest.fn(),
  };
  return { props, view: render(<CreateFamilyPresenter {...props} />) };
}

describe('CreateFamilyPresenter', () => {
  it('子どもの名前の欄は、見出しを出さずに読み上げで伝え、子どもを追加できる', async () => {
    const { props, view } = renderCreateFamily();
    await view;

    expect(screen.getByLabelText('2人目の名前')).toBeTruthy();
    expect(screen.queryByText('2人目の名前')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: '＋ 子どもを追加(4人まで)' }));
    expect(props.onAddChild).toHaveBeenCalled();
  });
});
