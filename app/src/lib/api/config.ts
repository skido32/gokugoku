import Constants from 'expo-constants';

const DEV_API_PORT = 3001; // docker-compose.yml の API

// API の場所。本番はビルド時の環境変数で渡す。
// 開発中は、開発サーバー(Metro)と同じ Mac の API を使う(実機からは Mac の IP で届く)
export function apiBaseUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, '');

  const host = Constants.expoConfig?.hostUri?.split(':')[0] ?? 'localhost';
  return `http://${host}:${DEV_API_PORT}`;
}
