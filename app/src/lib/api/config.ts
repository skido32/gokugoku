import Constants from 'expo-constants';

// 本番の API(design.md 5.3)。秘密ではなく、ビルドごとに変えないため、コードに持つ。
// ビルドの環境変数にすると、OTA の更新(eas update)では入らずに配られてしまう
export const PRODUCTION_API_URL = 'https://gokugoku-api.skido.dev';

const DEV_API_PORT = 3001; // docker-compose.yml の API

// 開発中は、開発サーバー(Metro)と同じ Mac の API を使う(実機からは Mac の IP で届く)
export function apiBaseUrl(dev = __DEV__): string {
  if (!dev) return PRODUCTION_API_URL;

  const host = Constants.expoConfig?.hostUri?.split(':')[0] ?? 'localhost';
  return `http://${host}:${DEV_API_PORT}`;
}
