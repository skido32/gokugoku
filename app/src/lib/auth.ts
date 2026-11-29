import * as SecureStore from 'expo-secure-store';

// セッションのトークンは、端末の安全な保管場所(iOS は Keychain、Android は Keystore)にだけ置く(design.md 5.3)。
// - ロックを解除する前でも読めるよう AFTER_FIRST_UNLOCK にする(ロック画面からの記録を、後で足すため)。
// - 機種変更は引き継ぎコードで行うので、バックアップで別の端末に移さない(THIS_DEVICE_ONLY)。
const KEY = 'gokugoku.session_token';
const OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

export function loadToken(): Promise<string | null> {
  return SecureStore.getItemAsync(KEY, OPTIONS);
}

export function saveToken(token: string): Promise<void> {
  return SecureStore.setItemAsync(KEY, token, OPTIONS);
}

export function deleteToken(): Promise<void> {
  return SecureStore.deleteItemAsync(KEY, OPTIONS);
}
