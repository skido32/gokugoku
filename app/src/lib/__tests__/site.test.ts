import * as WebBrowser from 'expo-web-browser';

import { appVersion, openSitePage } from '@/lib/site';

jest.mock('expo-constants', () => ({ __esModule: true, default: { expoConfig: { version: '1.2.3' } } }));
jest.mock('expo-web-browser', () => ({ openBrowserAsync: jest.fn(() => Promise.resolve()) }));

describe('site', () => {
  it('Web のページを、アプリの中のブラウザで開く', async () => {
    await openSitePage('privacy');

    expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith('https://gokugoku.skido.dev/privacy');
  });

  it('アプリの版は、app.json の version', () => {
    expect(appVersion()).toBe('1.2.3');
  });
});
