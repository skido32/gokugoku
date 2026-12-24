# ゴクゴク - 双子の授乳記録

双子の授乳のタイミングを、夫婦で**ワンタップ**で記録・共有する、シンプルなアプリです。

- **1画面で2人分。** 2人を並べたホームで、「全員」ボタンなら1タップで2人分を記録できます。
- **夫婦で共有。** パートナーの記録が、数秒で自分の画面にも反映されます。
- **登録なし。** メールもパスワードも要りません。開いてすぐ使えます。招待コードで夫婦をつなぎます。
- **授乳だけ。** 機能を絞り、夜中に片手でも迷わない画面にしています。

> 開発中です(MVP)。まず作り手の家族で使い、TestFlight で配布します。

## なぜ作るか
双子の親として、既存の育児アプリは多機能すぎて続かず、シンプルなアプリには夫婦の共有と双子の記録がありませんでした。その両方を満たすものを作ります。詳しくは [競合調査](docs/competitors.md) を参照してください。

## ドキュメント
| 文書 | 内容 |
|---|---|
| [仕様書](docs/spec.md) | 何を作るか(要件、画面、受け入れ条件) |
| [設計書](docs/design.md) | どう作るか(アーキテクチャ、データモデル、API、設計判断) |
| [競合調査](docs/competitors.md) | 位置づけと差別化 |
| [ADR](docs/adr) | 設計判断の記録 |

主な設計判断:
- [0001 構成の方針](docs/adr/0001-architecture.md): API の独立、冪等な記録、論理削除
- [0002 React Native のアプリにする](docs/adr/0002-react-native.md): PWA と比較して決めた理由
- [0003 登録なしの匿名アカウント](docs/adr/0003-anonymous-account.md): メールを持たない理由と、その弱点への対策
- [0004 外からの定期実行で掃除する](docs/adr/0004-scheduled-cleanup.md): 保持期間を過ぎたデータを、ジョブ基盤なしで確実に消す方法

## 構成
| ディレクトリ | 内容 |
|---|---|
| `api/` | Rails 8.1(API mode)+ PostgreSQL |
| `app/` | React Native(Expo SDK 58)のアプリ |
| `web/` | Next.js。説明ページ、プライバシーポリシー、招待リンクの受け口(静的出力) |

本番は、API を Fly.io、DB を Neon、Web を Cloudflare Workers の静的配信に置きます(設計書 8 章)。

## 開発
```sh
docker compose up -d --build   # DB と API (http://localhost:3001)
curl localhost:3001/up         # ヘルスチェック
```

API のテスト / Lint:
```sh
docker compose exec api bin/rails test
docker compose exec api bin/rubocop
```

アプリ(Node 24 が必要。`app/.node-version`):
```sh
cd app
npm install
npm run dev                     # DB と API(docker compose)を起動してから、開発サーバーを開く。i でシミュレーター
npm run lint && npm run typecheck && npm test
```

## デプロイ(API)
API は Fly.io、DB は Neon に置きます(設計書 8 章)。設定は `api/fly.toml` です。

初回だけ:
```sh
brew install flyctl && fly auth login
cd api
fly apps create gokugoku-api            # 名前が使われていたら、fly.toml の app も合わせて変える
# Neon の接続文字列は、Pooled(ホスト名に -pooler)をアプリ用、Direct をマイグレーション用に使う
fly secrets set --stage \
  DATABASE_URL='<Pooled の接続文字列>' \
  DIRECT_DATABASE_URL='<Direct の接続文字列>' \
  RAILS_MASTER_KEY="$(cat config/master.key)"
```

デプロイ(マイグレーションは `bin/release` が先に流す):
```sh
cd api
fly deploy --ha=false                   # 1台で動かす(回数制限をメモリに持つため)
curl https://gokugoku-api.fly.dev/up
fly logs                                # Started ... for <IP> が自分の IP か確かめる
```

### 毎日の掃除
使われなくなった家族や、期限を過ぎたデータは、GitHub Actions(`.github/workflows/cleanup.yml`)が毎日 03:30 に消します(ADR 0004)。Fly の一時的なマシンで `bin/rails maintenance:cleanup` を動かし、終わったらマシンを消します。

初回だけ(トークンは画面やチャットに出さず、そのまま GitHub に渡す):
```sh
# Environment production を作り、main からだけ使えるようにする
gh api -X PUT repos/{owner}/{repo}/environments/production \
  -F 'deployment_branch_policy[protected_branches]=false' \
  -F 'deployment_branch_policy[custom_branch_policies]=true'
gh api -X POST repos/{owner}/{repo}/environments/production/deployment-branch-policies -f name=main
# このアプリ専用のデプロイ用トークン(1年で切れる。切れたら作り直す)
fly tokens create deploy -a gokugoku-api -x 8760h | gh secret set FLY_API_TOKEN --env production
```

手で動かすときは、Actions の「Daily cleanup」から Run workflow を押します。

コミットのルールは [CONTRIBUTING.md](CONTRIBUTING.md) を参照してください。
