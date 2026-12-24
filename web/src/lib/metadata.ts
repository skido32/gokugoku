import type { Metadata } from 'next';

// 共有したときの情報の、全ページで同じ部分。ページで openGraph を書くと、レイアウトの openGraph は丸ごと置き換わるため、そのときはここから入れる
export const OPEN_GRAPH = { siteName: 'ゴクゴク', locale: 'ja_JP', type: 'website' } as const;

type Page = { path: `/${string}`; title?: string; description?: string };

// 検索に載せるページのメタデータ。正式な住所(canonical)を、末尾に / を付けた形で入れる(design.md 5.5)。
// openGraph はここで書かない。ページで書くと、レイアウトの openGraph と共有の画像が引き継がれなくなるため
export function pageMetadata({ path, title, description }: Page): Metadata {
  // 値のないものは入れない(undefined を渡すと、レイアウトの既定のタイトルが共有の情報に引き継がれないため)
  return { ...(title && { title }), ...(description && { description }), alternates: { canonical: path } };
}
