# プロジェクトの方針(Claude Code 向け)

授乳記録アプリ「ゴクゴク」(ストアの表示は「ゴクゴク - 双子の授乳記録」。リポジトリ名・ディレクトリ名は `gokugoku`)。詳細は `docs/` を参照。
- 仕様: `docs/spec.md` / 設計: `docs/design.md` / 設計判断: `docs/adr/`
- 構成: `api/`(Rails 8.1 API + PostgreSQL)、`app/`(React Native / Expo。これから作る)、`web/`(Next.js 16。説明ページと招待リンクの受け口に縮小)
- 方針: 双子に特化した、シンプルな授乳記録アプリ。夫婦の共有と、1画面で2人分の記録が、差別化(`docs/adr/0002-react-native.md`)
- 認証: 登録なしの匿名アカウント。メールは持たない。Bearer トークン + 招待コード + 引き継ぎコード(`docs/adr/0003-anonymous-account.md`)

## コミット
- メッセージは、`CONTRIBUTING.md` の形式(`<type>(<scope>): <要約>`)に従う。
- 1つのコミットは、1つの理由で説明できる大きさにする。機能とそのテストは、同じコミットに入れる。
- コミットは、依頼されたときだけ作る。

## 実装
- Rails は Docker 内で動かす(ローカルの Ruby が古いため)。`docker compose` を使う。
- 設計書(`docs/design.md`)と矛盾する変更は、先に設計書を直す。
- 権限の分離(他の家族のデータが見えないこと)、冪等性、時刻の扱いは、テストで保証する。
- 子どもの個人情報は、最小限だけ扱う。ログに出さない。
- アプリ(React Native)のコンポーネントは、`index.tsx` / `presenter.tsx` / `hooks.ts` に分ける(`docs/design.md` 5.1「コンポーネントの書き方」)。
