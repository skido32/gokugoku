import { apiBaseUrl } from '../config';

describe('apiBaseUrl', () => {
  it('ビルド時に渡した URL を、末尾の / を除いて使う', () => {
    expect(apiBaseUrl('https://gokugoku-api.fly.dev/', false)).toBe('https://gokugoku-api.fly.dev');
  });

  it('開発中は、開発サーバーと同じ Mac の API を使う', () => {
    expect(apiBaseUrl(undefined, true)).toMatch(/^http:\/\/.+:3001$/);
  });

  it('本番のビルドで渡し忘れたら、すぐに分かるように止める', () => {
    expect(() => apiBaseUrl(undefined, false)).toThrow('EXPO_PUBLIC_API_URL');
  });
});
