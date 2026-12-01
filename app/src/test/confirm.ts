import { Alert, type AlertButton } from 'react-native';

// 確認のダイアログ(lib/confirm)で、押すボタンを決める。押さずに閉じるなら null
export function answerConfirm(choice: 'confirm' | 'cancel') {
  return jest.spyOn(Alert, 'alert').mockImplementation((_title, _message, buttons?: AlertButton[]) => {
    const button = buttons?.find((candidate) => (choice === 'cancel' ? candidate.style === 'cancel' : candidate.style !== 'cancel'));
    button?.onPress?.();
  });
}
