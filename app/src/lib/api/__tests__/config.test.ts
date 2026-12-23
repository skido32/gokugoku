import { apiBaseUrl } from '../config';

describe('apiBaseUrl', () => {
  it('本番は、gokugoku-api.skido.dev を使う', () => {
    expect(apiBaseUrl(false)).toBe('https://gokugoku-api.skido.dev');
  });

  it('開発中は、開発サーバーと同じ Mac の API を使う', () => {
    expect(apiBaseUrl(true)).toMatch(/^http:\/\/.+:3001$/);
  });
});
