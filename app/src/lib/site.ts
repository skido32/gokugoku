import Constants from 'expo-constants';
import * as WebBrowser from 'expo-web-browser';

// Web のページ(design.md 5.3)。ストアの審査で、アプリの中からプライバシーポリシーを開けることが求められる
// TODO: ドメイン(skido.dev)の取得と Web の公開がまだのため、今はどのページも開けない(リンク切れ)。
//       ストアの審査に出す前に、公開して3つのページが開けることを確かめる
export const SITE_URL = 'https://gokugoku.skido.dev';

export const SITE_PAGES = {
  support: `${SITE_URL}/support`,
  privacy: `${SITE_URL}/privacy`,
  terms: `${SITE_URL}/terms`,
} as const;

export type SitePage = keyof typeof SITE_PAGES;

// 外のブラウザに移ると戻りにくいため、アプリの中のブラウザで開く
export async function openSitePage(page: SitePage): Promise<void> {
  await WebBrowser.openBrowserAsync(SITE_PAGES[page]);
}

// 設定に出すアプリの版(app.json の version)
export function appVersion(): string | null {
  return Constants.expoConfig?.version ?? null;
}
