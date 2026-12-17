import Constants from 'expo-constants';

const DEV_API_PORT = 3001; // docker-compose.yml の API

// API の場所。本番はビルド時の環境変数で渡す(eas.json)。
// 開発中は、開発サーバー(Metro)と同じ Mac の API を使う(実機からは Mac の IP で届く)
export function apiBaseUrl(fromEnv = process.env.EXPO_PUBLIC_API_URL, dev = __DEV__): string {
  if (fromEnv) return fromEnv.replace(/\/$/, '');
  // 本番のビルドで渡し忘れたら、届かない Mac を探し続けず、すぐに分かるようにする
  if (!dev) throw new Error('EXPO_PUBLIC_API_URL is not set for this build');

  const host = Constants.expoConfig?.hostUri?.split(':')[0] ?? 'localhost';
  return `http://${host}:${DEV_API_PORT}`;
}
