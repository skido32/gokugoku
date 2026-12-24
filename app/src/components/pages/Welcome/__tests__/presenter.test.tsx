import { fireEvent, render, screen } from '@testing-library/react-native';

import { WelcomePresenter } from '@/components/pages/Welcome/presenter';

function renderWelcome(overrides: Partial<Parameters<typeof WelcomePresenter>[0]> = {}) {
  const props = {
    name: '',
    onChangeName: jest.fn(),
    error: null,
    canSubmit: false,
    submitting: false,
    onSubmit: jest.fn(),
    onOpenTerms: jest.fn(),
    onOpenPrivacy: jest.fn(),
    invited: false,
    onTransfer: jest.fn() as (() => void) | null,
    ...overrides,
  };
  return { props, view: render(<WelcomePresenter {...props} />) };
}

describe('WelcomePresenter', () => {
  it('送れないときは「次へ」を押せない', async () => {
    const { props, view } = renderWelcome({ canSubmit: false });
    await view;

    await fireEvent.press(screen.getByRole('button', { name: '次へ' }));

    expect(props.onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: '次へ' })).toBeDisabled();
  });

  it('利用規約とプライバシーポリシーを開ける', async () => {
    const { props, view } = renderWelcome();
    await view;

    await fireEvent.press(screen.getByRole('link', { name: '利用規約' }));
    await fireEvent.press(screen.getByRole('link', { name: 'プライバシーポリシー' }));

    expect(props.onOpenTerms).toHaveBeenCalled();
    expect(props.onOpenPrivacy).toHaveBeenCalled();
  });

  it('機種変更の人は、呼び名を入れずに引き継ぎへ進める', async () => {
    const { props, view } = renderWelcome();
    await view;

    await fireEvent.press(screen.getByRole('button', { name: '機種変更で引き継ぐ方はこちら' }));

    expect(props.onTransfer).toHaveBeenCalled();
  });

  it('エラーがあれば、説明の代わりに出す', async () => {
    const { view } = renderWelcome({ error: '20文字までにしてください' });
    await view;

    expect(screen.getByText('20文字までにしてください')).toBeOnTheScreen();
    expect(screen.queryByText(/記録した人として/)).toBeNull();
  });

  it('招待リンクから来たときは、招待を受け取ったことを出し、引き継ぎのリンクは出さない', async () => {
    const { view } = renderWelcome({ invited: true, onTransfer: null });
    await view;

    expect(screen.getByText('招待を受け取りました')).toBeOnTheScreen();
    expect(screen.queryByText(/機種変更で引き継ぐ/)).toBeNull();
  });
});
