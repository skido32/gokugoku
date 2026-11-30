# ゴクゴク 設計書

> **【2026-11-22 方針変更】** クライアントを PWA から React Native(Expo)のアプリに変更した([ADR 0002](adr/0002-react-native.md))。認証は、メールのコードをやめて、登録なしの匿名アカウントにした([ADR 0003](adr/0003-anonymous-account.md))。本書は、この2つを反映済み。


> 版: 0.1(ドラフト) / 対象: MVP
> 要件は [spec.md](spec.md) を参照。要件 ID(F-FEED-7 など)を、各節で対応づけている。

## 1. アーキテクチャ

### 1.1 全体像
```mermaid
flowchart LR
  subgraph Phone["スマホ"]
    App["アプリ(React Native / Expo)"]
    KC[(Keychain / Keystore)]
  end
  subgraph API["Rails API(Fly.io)"]
    C[Controllers]
    S[Services]
    M[Models]
  end
  DB[(PostgreSQL / Neon)]
  Web["小さな Web(Cloudflare Pages)<br/>ポリシー・説明・招待リンクの受け口"]

  App -- "HTTPS + Bearer" --> C --> S --> M --> DB
  App --- KC
  Web -. "ユニバーサルリンクでアプリを開く" .-> App
```

| 要素 | 技術 | 役割 |
|---|---|---|
| app | React Native(Expo)/ TypeScript | 画面、トークンの保管、ポーリング、再送 |
| api | Rails 8.1(API mode) | 認証・認可、ドメインロジック、永続化 |
| db | PostgreSQL 17 | 永続化 |
| web | Next.js 16(静的出力) | プライバシーポリシー、説明ページ、招待リンクの受け口(`apple-app-site-association`、`assetlinks.json`) |
| jobs | なし | MVP ではジョブ基盤も、非同期の送信も持たない(4.10) |

### 1.2 主な設計方針
| 方針 | 理由 |
|---|---|
| 認証は `Authorization: Bearer` のみ。Cookie は使わない | クライアントはアプリだけ。CSRF の考慮が要らない。トークンは端末の安全な保管場所に置く |
| 利用者は**匿名**で、メールアドレスを持たない | 初回の操作を最小にし、個人情報を減らす(ADR 0003) |
| API は `/v1` でバージョン管理し、OpenAPI で仕様を持つ | 古いバージョンのアプリが残っても動くようにする。型をアプリ側で生成する |
| 記録は**追記中心**で、取り消しは論理削除にする | 履歴を失わない。競合時の整合を保ちやすい |
| すべてのデータに `family_id` を持たせ、**常に家族で絞り込む** | 他の家族のデータが漏れる事故を構造的に防ぐ |

## 2. データモデル

### 2.1 ER 図
```mermaid
erDiagram
  users ||--o{ memberships : has
  families ||--o{ memberships : has
  families ||--o{ children : has
  families ||--o{ invitations : issues
  families ||--o{ feeding_events : has
  children ||--o{ feeding_events : receives
  users ||--o{ feeding_events : records
  users ||--o{ sessions : has
  users ||--o{ transfer_codes : issues

  users {
    uuid id PK
    string name "初回ガイドで入力。それまで NULL"
    datetime created_at
  }
  families {
    uuid id PK
    string name
    string time_zone
  }
  memberships {
    uuid id PK
    uuid user_id UK
    uuid family_id
    string role
  }
  children {
    uuid id PK
    uuid family_id
    string name
    date birthday
    string color
    int position
    string default_feeding_kind
  }
  feeding_events {
    uuid id PK
    uuid family_id
    uuid child_id
    uuid recorded_by_id
    datetime fed_at
    string kind
    int amount_ml
    uuid operation_id
    string client_request_id
    datetime deleted_at
  }
  invitations {
    uuid id PK
    uuid family_id
    uuid invited_by_id
    string code_digest UK
    datetime expires_at
    datetime accepted_at
  }
  sessions {
    uuid id PK
    uuid user_id
    string token_digest UK
    datetime last_used_at
    datetime revoked_at
  }
  transfer_codes {
    uuid id PK
    uuid user_id
    string code_digest UK
    datetime expires_at
    datetime used_at
  }
```

### 2.2 テーブル定義(要点)

主キーはすべて UUID v4(PostgreSQL の `gen_random_uuid()`)とする。連番にしないのは、ID から件数や順序が推測されるのを避けるため。v7 は作成時刻が ID に含まれ、この目的に反するので使わない(データ量が小さく、v7 の利点であるインデックスの局所性も効かない)。

種類や役割などの決まった値(`kind`, `default_feeding_kind`, `role`, `color`)は、**文字列 + CHECK 制約**で持つ。
- 整数の enum にしない理由: DB やログで値の意味が読めず、定義の順番を変えると既存データの意味が変わるため。
- PostgreSQL の enum 型にしない理由: 値の追加に `ALTER TYPE` が要り、一度足した値を消せないため。CHECK なら貼り直すだけで済む。
- Rails の enum(または inclusion の検証)に加えて CHECK を置き、Rails を通らない書き込みでも不正な値を防ぐ。

文字数の上限(アプリと API で同じ値を使う):

| 項目 | 上限 |
|---|---|
| 利用者の呼び名 | 20文字 |
| 家族名 | 30文字 |
| 子どもの名前 | 20文字 |

#### users
| カラム | 型 | 制約 | 備考 |
|---|---|---|---|
| name | string | NULL 可 | 呼び名(履歴の記録者に出す)。**初回ガイドで入力させる**。入力前は NULL で、画面では「あなた」と表示する |

家族への参加・作成の時点で、呼び名を必須にする(API で検証する)。

#### families
| カラム | 型 | 制約 | 備考 |
|---|---|---|---|
| name | string | NOT NULL | |
| time_zone | string | NOT NULL, 既定 `Asia/Tokyo` | 履歴の日付区切りに使う |

`time_zone` は、IANA のタイムゾーン名(例: `Asia/Tokyo`)だけを受け付ける。

#### memberships
| カラム | 型 | 制約 |
|---|---|---|
| user_id | uuid | NOT NULL, **UNIQUE**(MVP は1家族のみ。F-FAM-5) |
| family_id | uuid | NOT NULL, FK |
| role | string | NOT NULL, CHECK(`owner` / `member`) |

利用者の削除・家族の削除で、所属も消える(ON DELETE CASCADE)。

家族の最大6人は、アプリケーション側で検証する(F-FAM-4)。

#### children
| カラム | 型 | 制約 |
|---|---|---|
| family_id | uuid | NOT NULL, FK |
| name | string | NOT NULL |
| birthday | date | |
| color | string | NOT NULL, CHECK(下の色の名前) |
| position | integer | NOT NULL, CHECK 0〜3。家族内で UNIQUE(遅延評価。並べ替えで入れ替えられるように) |
| default_feeding_kind | string | NOT NULL, 既定 `formula`, CHECK(`formula` / `breast` / `mixed`)。いつもの種類(F-CHILD-5, F-FEED-3) |

- 人数の上限(4人)は、アプリケーション側で検証する(F-CHILD-3)。
- 色は、色の値ではなく**名前**で持つ(`blue` / `pink` / `green` / `orange` / `purple` / `yellow`)。実際の色はアプリが決める。登録時は、家族の中で使われていない色を順に割り当てる(F-CHILD-2)。
- `UNIQUE (family_id, id)` を持たせ、feeding_events から複合の外部キーで参照する(下記)。
- 色は、家族の中で重ねない(色で見分けるため。アプリ側で検証)。
- 生年月日は未来の日付を受け付けない。「今日」は家族のタイムゾーンで決める(UTC だと、日本の朝に今日の日付が未来扱いになる)。

#### feeding_events
| カラム | 型 | 制約 | 備考 |
|---|---|---|---|
| family_id | uuid | NOT NULL, FK | 認可と絞り込みのため冗長に持つ |
| child_id | uuid | NOT NULL, FK(ON DELETE CASCADE) | F-CHILD-4 |
| recorded_by_id | uuid | NULL 可, FK(ON DELETE SET NULL) | 作成時は必ず入れる。利用者が削除されても履歴は残すため、NULL 可とする(「退会したユーザー」と表示) |
| fed_at | timestamptz | NOT NULL | UTC で保存 |
| kind | string | NOT NULL, CHECK | `formula`(ミルク)/ `breast`(母乳)/ `mixed`(混合: 母乳のあとにミルクを足す) |
| amount_ml | integer | CHECK 0〜500。`kind = 'breast'` なら NULL(CHECK) | 任意。ミルクの量(混合は、足したミルクの量)。母乳の量は持たない(F-FEED-4) |
| operation_id | uuid | NOT NULL | 「全員」で記録したときの束ね |
| client_request_id | string | NOT NULL | 冪等性キー(クライアントが生成) |
| deleted_at | timestamptz | | 論理削除 |

インデックス:
- `(family_id, fed_at DESC) WHERE deleted_at IS NULL` ― 履歴の取得
- `(child_id, fed_at DESC) WHERE deleted_at IS NULL` ― 子ごとの前回授乳
- `UNIQUE (family_id, client_request_id, child_id)` ― **冪等性の担保**(論理削除済みも対象)
- `(operation_id)` ― 束ねた取り消し

外部キー:
- `(family_id, child_id)` → `children (family_id, id)`(ON DELETE CASCADE)。**記録の家族と、子どもの家族が一致することを、DB で保証する**。他の家族の子どもに記録を付ける誤りを、構造的に防ぐ。
- `family_id` → `families`(ON DELETE CASCADE)。

#### invitations / sessions / transfer_codes
トークンとコードは**平文を保存しない**。セッションのトークン(256ビットの乱数)は SHA-256 のハッシュを保存する。招待コードと引き継ぎコードは、桁数が短く総当たりの余地があるため、**秘密鍵つきの HMAC** を保存する。平文は、API の応答と端末の中にだけ現れる。

| 種類 | 形式 | 推測への強さ |
|---|---|---|
| セッションのトークン | 256ビットの乱数(Base64URL) | 総当たりは不可能 |
| 招待コード | 8文字(紛らわしい文字を除いた32種。約40ビット) | 有効期限、1回限り、回数制限で守る |
| 引き継ぎコード | 12文字(同じ32種。約60ビット) | 同上。家族ではなく利用者そのものを渡すので、招待より長くする |

- コードの文字は `23456789ABCDEFGHJKLMNPQRSTUVWXYZ`(0, 1, I, O を除く)。照合の前に、大文字にし、ハイフンや空白を取り除く(入力の揺れを吸収する)。
- HMAC の鍵は、`secret_key_base` から用途ごとに導出する(`key_generator`)。新しい秘密情報を増やさないため。

| テーブル | 有効期限 | 備考 |
|---|---|---|
| transfer_codes | 24時間(F-AUTH-3) | 1回限り。使用時に `used_at` を記録し、その利用者の他のセッションをすべて失効させる。再発行すると古い未使用分を失効させる |
| invitations | 7日(F-FAM-3) | 再発行時に、古い未使用分を失効させる |
| sessions | **時間では切れない**(F-AUTH-2) | 匿名アカウントでは、切れると戻れなくなるため。`revoked_at` で失効させる。`last_used_at` は1日1回だけ更新する(書き込みを減らす) |

## 3. API 設計

### 3.1 共通事項
- ベースパス: `/v1`。アプリから直接呼ぶ(例: `https://api.<ドメイン>/v1/...`)。
- 形式: JSON。時刻は ISO 8601(UTC、`Z` 付き)。
- 認証: `Authorization: Bearer <token>` のみ。Cookie は使わないため、CSRF 対策は不要。ブラウザから呼ばれる想定がないため、CORS も許可しない。
- アプリのバージョンをヘッダー(`X-App-Version`)で送る。対応外の古いバージョンには `426` を返し、更新を促せるようにする。
- エラー形式:
```json
{ "error": { "code": "validation_failed", "message": "…", "details": { "fed_at": ["blank"] } } }
```

- `details` には、メッセージではなく**エラーの種類**(`blank`, `too_long`, `taken`, `too_many_children` など)を入れる。表示する文言は、アプリが日本語で決める。

| HTTP | code の例 | 意味 |
|---|---|---|
| 401 | `unauthenticated` | トークンがない、または失効した |
| 403 | `forbidden` | 家族の中で、権限がない(メンバーが他の人を外す) |
| 404 | `not_found` | 存在しない、**他の家族のリソース**(存在を隠す)、または家族に入っていない |
| 409 | `already_in_family` | すでに家族に入っている(家族を作る・参加する) |
| 422 | `validation_failed` | 入力不正。ほかに `invalid_code`(使えないコード)、`name_required`(呼び名が未設定)、`family_full`(満員) |
| 429 | `rate_limited` | 回数制限 |

### 3.2 エンドポイント一覧

| メソッド | パス | 要件 | 説明 |
|---|---|---|---|
| POST | `/v1/accounts` | F-AUTH-1 | 匿名の利用者とセッションを作り、トークンを返す(認証不要) |
| POST | `/v1/transfer_codes` | F-AUTH-3 | 引き継ぎコードを発行する |
| POST | `/v1/transfers` | F-AUTH-3 | 引き継ぎコードで、新しい端末のセッションを作る(認証不要) |
| DELETE | `/v1/sessions/others` | F-AUTH-2 | 自分の他の端末のセッションを、すべて失効させる |
| GET | `/v1/me` | | 自分の情報と所属家族 |
| PATCH | `/v1/me` | F-FAM-1 | 呼び名を設定する |
| DELETE | `/v1/me` | F-DATA-1,2 | アカウント削除 |
| POST | `/v1/families` | F-FAM-1, F-CHILD-1 | 家族と子どもを、まとめて作る |
| GET | `/v1/family` | F-FAM-1 | 自分の家族とメンバー |
| PATCH | `/v1/family` | F-FAM-1 | 家族の設定(名前) |
| POST | `/v1/family/invitations` | F-FAM-3 | 招待コードを発行(リンクはアプリが組み立てる) |
| POST | `/v1/invitations/preview` | F-FAM-1 | 招待コードを本文で受け取り、参加の前に家族名と招待した人を返す |
| POST | `/v1/invitations/accept` | F-FAM-1〜5 | 招待コードを本文で受け取り、家族に参加する。コードを URL に入れない(ログに残さないため) |
| DELETE | `/v1/family/memberships/:id` | F-FAM-6 | メンバーを外す / 退出する |
| GET | `/v1/children` | | 子ども一覧 |
| POST | `/v1/children` | F-CHILD-1 | 子どもを登録 |
| PATCH | `/v1/children/:id` | F-CHILD-4, F-CHILD-5 | 子どもを更新(名前・色・並び順・いつもの種類) |
| DELETE | `/v1/children/:id` | F-CHILD-4 | 子どもを削除 |
| GET | `/v1/dashboard` | F-VIEW-1〜6 | ホームの表示に必要な情報をまとめて返す |
| GET | `/v1/feedings` | F-VIEW-3 | 履歴(カーソル方式) |
| POST | `/v1/feedings` | F-FEED-1〜10 | 授乳を記録する |
| PATCH | `/v1/feedings/:id` | F-FEED-8 | 1件を修正する |
| DELETE | `/v1/feedings/operations/:operation_id` | F-FEED-6 | 操作単位で取り消す |
| DELETE | `/v1/feedings/:id` | F-FEED-8 | 1件だけ削除する |

### 3.3 主要 API の詳細

#### POST /v1/feedings
リクエスト:
```json
{
  "client_request_id": "0198f3c2-…",
  "child_ids": ["…A…", "…B…"],
  "fed_at": "2026-11-15T12:40:03Z",
  "kind": "formula",
  "amount_ml": null
}
```
- `client_request_id`: クライアントが**タップごとに**生成する UUID。同じ操作の再送では同じ値を使う。
- `child_ids`: 1人以上。すべて自分の家族の子どもでなければならない。
- `kind` を省略すると、**子どもごとの `default_feeding_kind`** を使う(「全員」でも、子ごとに種類が変わりうる)。指定した場合は、すべての子に同じ種類を使う(履歴からの後追い記録など)。
- `kind` が `breast` の記録は、`amount_ml` を保存しない(送られても NULL にする)。

レスポンス(新規作成は **201**、同じ `client_request_id` の再送は **200** で同じ内容):
```json
{
  "operation_id": "…",
  "feedings": [
    { "id": "…", "operation_id": "…", "child_id": "…A…", "fed_at": "…", "kind": "formula",
      "amount_ml": null, "deleted": false, "recorded_by": { "id": "…", "name": "パパ" } },
    { "id": "…", "child_id": "…B…", "…": "…" }
  ],
  "warnings": [
    { "code": "possibly_duplicate", "child_id": "…A…",
      "by": { "name": "ママ" }, "seconds_ago": 120 }
  ]
}
```

- 取り消した操作を同じ `client_request_id` で再送すると、200 で `"deleted": true` の記録を返す(復活させない)。
- `warnings` は、同じ子に**他の人が**、この記録の時刻の前後5分以内に記録した(取り消していない)ものがあるときに入れる。`seconds_ago` は時刻の差(秒、絶対値)。
- `child_ids` に家族の子どもでない ID が1つでもあれば **404**(1件も記録しない)。
- 記録の作成と同じリクエストで、その家族の保持期間を過ぎた記録を消す(4.10)。

検証ルール:
| 項目 | ルール |
|---|---|
| `fed_at` | ISO 8601。省略時はサーバー時刻。**サーバー時刻より2分を超えて未来なら 422**。2分以内の未来は、サーバー時刻に丸める(端末の時計のずれの許容)。 |
| `kind` | `formula` / `breast` / `mixed`。省略可(上記)。 |
| `amount_ml` | 0〜500 の整数。`breast` では NULL にする。 |
| `fed_at`(下限) | 保持期間(90日)より前なら 422(F-DATA-4)。 |
| `child_ids` | 重複不可。1〜4件。 |

#### GET /v1/dashboard
```json
{
  "server_time": "2026-11-15T12:40:05Z",
  "children": [
    { "id": "…", "name": "A", "color": "blue", "position": 0, "default_feeding_kind": "formula",
      "last_feeding": { "id": "…", "fed_at": "…", "kind": "formula", "amount_ml": 120,
                        "recorded_by": { "name": "ママ" } },
      "amount_suggestions": {
        "formula": { "last_ml": 120, "frequent_ml": [100, 120, 140] },
        "mixed":   { "last_ml": null, "frequent_ml": [] } } }
  ],
  "recent_feedings": [ { "…": "…" } ],
  "cursor": "…"
}
```
- `server_time` により、クライアントは端末の時計のずれを補正して経過時間を表示する(F-VIEW-2)。
- `amount_suggestions` は、量の入力の最初の値と「よく使う量」に使う(4.12)。量を持たない母乳は含めない。
- `ETag` を付け、変化がなければ **304** を返す(ポーリングの負荷を下げる。F-VIEW-5)。
  - ETag の元: 家族の記録の最終更新時刻と件数、子どもの最終更新時刻と人数、メンバーの呼び名の最終更新時刻と人数、現在時刻(10分単位)。`server_time` は含めない(毎回変わるため)。
  - 304 のとき、アプリは前回の内容と、前回の `server_time` から求めた時計のずれを使い続ける。経過時間はアプリが1分ごとに計算するので、304 でも表示は進む。
  - 10分単位の時刻を含めるのは、直近24時間の窓が動いて、古い記録が外れるため。
- `children[].last_feeding` は、取り消していない最新の記録。記録がなければ `null`(「記録なし」。F-VIEW-6)。
- `recent_feedings` は直近24時間の記録をすべて、新しい順に返す。`cursor` は、その続き(24時間より前)を `GET /v1/feedings` で読むためのもの。24時間に記録がなければ `null`(カーソルなしで呼べば、最新から読める)。

#### GET /v1/feedings
履歴(F-VIEW-3)。`?cursor=…&limit=50`(`limit` は1〜100)。
```json
{ "feedings": [ { "…": "…" } ], "cursor": "…" }
```
- 新しい順(`fed_at` の降順、同じ時刻は `id` の降順)。取り消していない、保持期間内の記録だけ。
- カーソルは `(fed_at, id)` の組を Base64URL にしたもの。アプリは中身を解釈しない。時刻だけでなく `id` も含めるのは、同じ時刻の記録(「ふたり」の記録)があっても、ページの境目で漏れや重複が起きないようにするため。
- 続きがなければ `cursor` は `null`。不正なカーソルは 422。

#### DELETE /v1/feedings/operations/:operation_id
同じ `operation_id` の記録を、**1つのトランザクションで**まとめて論理削除する。すでに削除済みの場合も **204**(冪等)。家族の中にその操作がなければ **404**。`DELETE /v1/feedings/:id`(1件だけ)も同じく、削除済みなら 204。

#### PATCH /v1/feedings/:id
1件の `kind`・`amount_ml`・`fed_at` を変える(記録した直後の表示と、履歴の修正で使う。F-FEED-8, F-FEED-11)。
- `kind` を `breast` に変えると、`amount_ml` は NULL になる。
- `fed_at` の検証(未来・保持期間)は、作成と同じ。取り消した記録は直せない(404)。
- 「全員」の記録を直すときは、子ごとに1件ずつ送る(子によって種類と量が違うため)。時刻を直すときは、同じ `operation_id` の記録すべてに同じ時刻を送る。

#### POST /v1/accounts / POST /v1/transfers
トークンの平文は、この応答でだけ返す(**201**)。
```json
{ "token": "…(43文字)", "user": { "id": "…", "name": null } }
```
- `POST /v1/transfers` は `{ "code": "…" }` を受け取る。誤り・期限切れ・使用済みのコードは、どれも同じ **422** `invalid_code` を返す(どれに当たったかを推測させない)。

#### 家族を作る・参加する・抜ける
- `POST /v1/families` は、家族と子ども(1〜4人)を**1つのトランザクションで**作る。本文は `{ "family": { "name": "…", "time_zone": "Asia/Tokyo", "children": [{ "name": "あお" }, { "name": "もも", "birthday": "2026-10-01" }] } }`。子どもの色と位置は、並べた順に割り当てる。子どもがいなければ **422** `validation_failed`(`details.children` に `blank`)。
  - まとめる理由: 子どもは1人以上(F-CHILD-3)。別々に作ると、途中で通信が切れたときに、子どものいない家族が残る。ホームが「子どもがいない」状態を扱わずに済む。
  - 応答が届かずに送り直した場合は、**409** `already_in_family` になる。アプリは、これを「作れていた」とみなして続ける。
- `POST /v1/families` と `POST /v1/invitations/accept` は、呼び名が未設定なら **422** `name_required`、すでに家族に入っていれば **409** `already_in_family`。どちらも、成功すると家族とメンバーを返す。
- `POST /v1/family/invitations` は `{ "code": "…(8文字)", "expires_at": "…" }` を返す。家族の誰でも発行できる。リンク(`https://<ドメイン>/invite/<コード>`)はアプリが組み立てる(API がドメインを知らなくてよいように)。満員なら **422** `family_full`。
- `POST /v1/invitations/preview` は `{ "family": { "name": "…", "members_count": 2 }, "invited_by": { "name": "ママ" } }` を返す。コードは使わない。
- `DELETE /v1/family/memberships/:id`: オーナーは誰でも外せる。メンバーは自分だけ(他の人なら **403**)。
  - オーナーが抜けると、最も早く参加した人がオーナーを引き継ぐ。
  - 最後の1人が抜けると、家族と子ども・記録をすべて消す(F-DATA-2 と同じ扱い)。
  - 同時に抜けても矛盾しないよう、家族の行をロックしてから処理する。参加も同じく、家族の行をロックして人数の上限を守る。

#### 子ども(`/v1/children`)
- 登録(`POST`)では、名前は必須、生年月日・色・いつもの種類は任意。色と位置は、空いているものを順に割り当てる。同時の登録で4人を超えないよう、家族の行をロックする。
- 変更(`PATCH`)で `position` を指定すると、移動先にいる子と**位置を入れ替える**(一意制約は遅延評価なので、1つのトランザクションで入れ替えられる)。他の項目が不正なら、並び順も変えない。
- 削除(`DELETE`)すると、その子の記録も消え(ON DELETE CASCADE)、残った子の位置を 0 から詰める。子どもは1人以上(F-CHILD-3)なので、最後の1人は消せない(422、`details.base` に `last_child`)。

#### POST /v1/transfer_codes
```json
{ "code": "…(12文字)", "expires_at": "…" }
```

#### GET /v1/me / PATCH /v1/me
```json
{ "user": { "id": "…", "name": "パパ" }, "family": { "id": "…", "name": "…", "role": "owner" } }
```
- 家族に入る前は `"family": null`。`PATCH` は `{ "user": { "name": "…" } }` を受け取る。

#### DELETE /v1/me(F-DATA-1, F-DATA-2)
- アカウントを削除し、**204** を返す。確認はアプリの画面で行い、API では求めない。
- 家族に入っていれば、先に家族から抜ける(`DELETE /v1/family/memberships/:id` と同じ処理)。オーナーなら最も早く参加した人が引き継ぎ、最後の1人なら家族と子ども・記録をすべて消す。
- 利用者の行は物理削除する。セッション・引き継ぎコードは一緒に消え(ON DELETE CASCADE)、使っていた端末のトークンはその時点で使えなくなる。
- 家族が残る場合、その人が付けた記録は残し、記録者を NULL にする(アプリは「退会したユーザー」と表示する)。発行した招待コードも残し、発行者を NULL にする。
- 1つのトランザクションで行う。途中で失敗したら、家族から抜けたことも戻す。

## 4. 主要な設計判断

### 4.1 冪等性(F-FEED-7)
**課題**: 通信が不安定なとき、クライアントはリクエストが届いたか分からず再送する。二重タップもある。

**方式**:
1. クライアントはタップごとに `client_request_id` を生成し、再送でも同じ値を使う。
2. サーバーは `UNIQUE (family_id, client_request_id, child_id)` の制約で、二重登録を DB レベルで防ぐ。
3. 再送を受けた場合は、**先に `client_request_id` で既存の記録を検索**し、あればそれを返す(200)。
4. 検索と登録の間に別の同一リクエストが割り込んだ場合は、一意制約違反を捕捉し、既存の記録を返す。

アプリケーションの検索だけに頼らず、**最終的な防御は DB の制約**に置く。

### 4.2 「全員」の扱い(F-FEED-6)
- 1回のタップで、子どもの数だけ記録を作り、同じ `operation_id` を付ける。
- 作成は**1つのトランザクション**で行い、一部の子だけ記録される状態を作らない。
- 取り消しは `operation_id` 単位。個別の修正は、1件ごとに行える。
- `operation_id` は**サーバーが生成**する。クライアントには冪等性キーだけを持たせ、責務を分ける。

### 4.3 夫婦の同時入力と重複の扱い(F-FEED-10)
**課題**: 夫婦がほぼ同時に同じ子へ記録すると、同じ授乳が二重に残る可能性がある。

**判断**: **拒否せず、記録した上で知らせる**。
- 理由: 本当に2回飲ませた場合もあり、サーバーが「重複」と断定できない。記録の欠落は、二重記録より害が大きい。
- 方式: 登録時に、同じ子で直近5分以内の他者の記録を検索し、あれば `warnings` に入れて返す。UI で「ママが2分前に記録済み」と表示し、取り消しを促す。

### 4.4 リアルタイム反映(F-VIEW-5)
- **MVP はポーリング**: 画面が表示されている間、5秒ごとに `GET /v1/dashboard` を呼ぶ。`ETag` で、変化がなければ 304 を返す。
- 画面が非表示のときは停止し、再表示時に即時取得する(電池と通信量の節約)。
- 自分の操作は**楽観的更新**で即座に画面へ反映し、サーバーの応答で確定する。
- 家族数が少ないため、負荷は小さい。体感で遅ければ、Action Cable(WebSocket)へ置き換える(ADR で記録)。
- **ポーリングは、本番DB(Neon の無料プラン)を起こし続ける**。画面が非表示のときに止めることは、体感だけでなく、DBの計算時間(月100 CU 時間)の節約にもなる。画面を開きっぱなしにした場合に備え、**操作がない状態が一定時間(例: 5分)続いたら、ポーリングの間隔を延ばすか止める**。

### 4.5 時刻の扱い
- DB は `timestamptz`(UTC)。API も UTC の ISO 8601。
- 履歴の日付区切りは、`families.time_zone` を使って**クライアントで**変換する。
- 経過時間は、`server_time` と端末の時刻の差を補正して計算する(F-VIEW-2)。
- 端末の時刻で `fed_at` を決める理由は、通信が遅れても**タップした瞬間**を記録するため(F-FEED-2)。

### 4.6 論理削除
- 取り消しは `deleted_at` を設定する。通常の取得は `deleted_at IS NULL` に限定し、`default_scope` ではなく**明示的なスコープ**(`FeedingEvent.active`)で扱う。
- ただし、アカウント削除・家族削除(F-DATA-1,2)と、子どもの削除は**物理削除**する(個人情報を残さないため)。
- 冪等性の制約は、論理削除済みも対象にする。取り消した操作の再送で、記録が復活しないようにするため。
- 論理削除した記録は、**24時間後に物理削除**する(4.10)。再送が起こりうる時間は短いため、この期間で足りる。

### 4.7 認証(F-AUTH-1〜5、ADR 0003)
1. **初回起動**: アプリは、Keychain / Keystore にトークンがなければ `POST /v1/accounts` を呼ぶ。サーバーは、利用者(呼び名は NULL)とセッションを作り、トークンの平文を**この応答でだけ**返す。アプリはすぐに安全な保管場所へ保存する。家族はまだ作らない。
2. **家族を作る / 参加する**: 初回ガイドで、呼び名を入力し、「家族を作る」(`POST /v1/families`)か「招待コードで参加」(`POST /v1/invitations/accept`)を選ぶ。家族を作らずに参加するので、空の家族が残らない。
3. **API の呼び出し**: `Authorization: Bearer <token>`。サーバーはトークンの SHA-256 で `sessions` を引き、`revoked_at` が空なら認証する。比較はハッシュの一致検索で行う。
4. **引き継ぎ**: 古い端末で `POST /v1/transfer_codes` を呼び、12文字のコードを画面に出す。新しい端末の初回ガイドで「引き継ぐ」を選んで入力すると、`POST /v1/transfers` が、期限内・未使用を確認し、新しいセッションを作る。同じトランザクションで、コードを使用済みにし、**その利用者の他のセッションをすべて失効**させる(古い端末が盗まれていても、引き継ぎ後は使えない)。
5. **端末の紛失**: 家族の他の利用者が、招待し直す。新しい端末は、別の利用者として参加する。古い利用者は、オーナーが家族から外す(F-FAM-6)。過去の記録の記録者名は、そのまま残る。
6. **回数制限**(Rails 8 の `rate_limit`):
   - `POST /v1/accounts`: IP ごと(例: 1時間に10回)。
   - `POST /v1/invitations/preview` と `accept`(回数は共有): IP ごと、および利用者ごとに10分5回。`POST /v1/transfers`: IP ごとに10分5回(認証前のため)。コードの長さ、有効期限、1回限りと組み合わせて、総当たりを現実的でなくする。
   - IP は `request.remote_ip` で取る。本番ではプロキシ(Fly.io)の後ろで動くため、デプロイの準備で、信頼するプロキシの設定を確認する(全員が同じ IP に見えると、回数制限が全体にかかってしまう)。
   - 回数の保存先は、Rails のキャッシュ(`:memory_store`)。本番は1台・1プロセスで動かすので、プロセス内の保存で足りる。再起動で回数は消えるが、コードの強さと有効期限で補う。台数を増やす場合は、DB を保存先にする(Solid Cache を primary に置く)ことを ADR で検討する。
7. **使われていない利用者**: 家族に入らないまま30日使われなかった利用者は、1日1回の掃除(4.10)で削除する。初回起動だけして放置された利用者を溜めない。

> **iOS の Keychain**: アプリを削除しても Keychain の項目が残る場合があり、再インストール時に同じ利用者に戻れることがある。ただし、OS の仕様として保証されていないため、**これに頼らない**(引き継ぎコードと再招待を正規の手段とする)。

### 4.8 認可
- 認可の単位は**家族**。すべてのコントローラーは、`current_family` から辿って取得する(例: `current_family.children.find(id)`)。
- 他の家族のリソースは **404** を返し、存在を知らせない。
- 権限差があるのは、メンバーを外す操作(オーナーのみ)と、家族の削除のみ。それ以外は、家族の全員が同じ権限。
- 認可の漏れを防ぐため、**他の家族のデータにアクセスできないこと**を確認するリクエストテストを、全エンドポイントに用意する。

### 4.9 クライアントの再送(F-FEED-7, 非機能「信頼性」)
- 記録リクエストが失敗(ネットワークエラー・5xx)した場合、**同じ `client_request_id` で**自動再送する(指数バックオフ、最大数回)。
- 画面には「送信中…」「未送信」の状態を示し、失敗が続いたら手動の再送を促す。
- 永続的なオフラインキュー(端末のストレージに未送信の記録を残す仕組み)は、MVP の範囲外。冪等性があるため、後から追加できる。

### 4.10 データの保持と削除(F-DATA-3, F-DATA-4)
- 授乳記録の保持期間は**90日**。必要以上に子どもの記録を持たない方針による(容量の節約が目的ではない。1年分でも数MB程度)。
- **削除は、1日1回の掃除(`bin/rails maintenance:cleanup`)で行う**([ADR 0004](adr/0004-scheduled-cleanup.md))。GitHub Actions の定期実行から、Fly.io の一時的なマシンで動かす。
  - 消すもの: 90日を過ぎた授乳記録、論理削除から24時間を過ぎた記録、失効したセッション、使用済み・期限切れの招待コードと引き継ぎコード、放置された利用者(4.7 の 7)。
  - 1,000件ずつ分けて消す。何度流しても結果は同じ。ログには、消した件数だけを出す。
  - 記録するときに消す方式だけでは、記録をやめた家族のデータが残り続けるため。
- 授乳記録を作るときにも、その家族の90日を過ぎた記録を消す(掃除が止まったときの二重の守り)。
- `fed_at` が保持期間より前の記録は、受け付けない(422)。作ってすぐ削除される記録を、防ぐため。
- MVP にはジョブ基盤を入れない。メール送信もないため、非同期の処理は要らず、定期実行は上の掃除だけなので外から動かす。掃除以外の非同期の処理が必要になった時点で、Solid Queue などを検討する(ADR で記録)。
  - Solid Queue は、常にDBへ問い合わせるため、Neon の無料プランでは、DBの停止を妨げて計算時間を消費する(私の推測。実運用で確認)。

### 4.11 記録した直後の操作(F-FEED-7, F-FEED-11, F-FEED-12)
- 押した瞬間に、楽観的更新でカードを「たった今」にし、軽く振動させる。通信は裏で行う(4.4, 4.9)。
- 画面の下に「記録しました」を **5秒** 表示する。表示中は、次の操作ができる。
  - **種類の変更(1タップ)**: その記録に `PATCH /v1/feedings/:id` を送る。例外の回(いつもは母乳だが今回はミルク、など)を、入力画面を開かずに直すため。
  - **量を入れる**: 量・種類の入力を開く。「全員」の記録では、全員分を1画面で直せる入力を開き、子ごとに PATCH を送る。
  - **取り消し**: `DELETE /v1/feedings/operations/:operation_id`。
- 押したボタンは **3秒** 押せなくする(二重タップの防止)。冪等性キー(4.1)は再送の対策で、別のタップは別の操作として扱うため、二重タップはクライアントで防ぐ。
- 「押したら量の入力を開く」は**端末ごとの設定**で、サーバーには保存しない(夫婦で使い方を分けられるようにするため)。

### 4.12 量の入力(F-FEED-4, F-FEED-13)
- **±ボタン**: 1回で 10ml 増減する。長押しの間は続けて増減し、押し続けるほど速くする。範囲は 0〜500ml で、端では押せなくする。値が空のときに＋を押すと 10ml になる。
- **数字を押す**: テンキーで直接入力する(125ml のような半端な量のため)。
- **最初の値**: その子の、同じ種類で量のある直近の記録の量(`last_ml`)。なければ空。入力画面で種類を変えたとき、まだ量を触っていなければ、その種類の `last_ml` に切り替える。
- **よく使う量**: その子・その種類で、最大5つを小さい順に並べる(`frequent_ml`)。前回の量(`last_ml`)は必ず含め、残りを直近7日間に記録した回数の多い順に選ぶ。同じ回数なら、新しく記録した方を優先する。前回の量を必ず含めるのは、量を増やした直後でも、その量を選び直せるようにするため(回数が他の量に追いつくまで待たせない)。5つに満たないときは、アプリが 20/40/60/80/100 のうち重複しないもので補い、小さい順に並べる。
  - サーバーで集計する理由: ホームは24時間分の履歴しか持たないため。対象は `deleted_at IS NULL` かつ `amount_ml IS NOT NULL` の記録で、既存のインデックス `(child_id, fed_at) WHERE deleted_at IS NULL` で絞る(子ども1人あたり7日で数十件のため、新しいインデックスは要らない)。
  - 固定の選択肢にしない理由: 飲む量は月齢とともに 20ml 前後から 200ml 以上に増えるため。月齢から目安の量を出すことはしない(仕様の「判断しない」)。
- 送信は [保存する] を押したときだけ行う(±のたびには送らない)。
- 入力は、下から出る画面(`components/AmountEditor`)。記録した直後の [量を入れる](1人)/ [直す](複数)から開く。複数なら、子ごとの欄を縦に並べる。履歴の修正でも同じ部品を使う。
  - 時刻は、この画面では直さない(押した瞬間が正しいことがほとんどのため)。時刻の修正は、履歴から行う。
  - [保存する] を押すと、すぐに画面を閉じて結果を出し、裏で送る(記録と同じく楽観的に更新する)。失敗したら、元に戻して知らせる。

## 5. フロントエンド設計(アプリ)

### 5.1 構成
Expo SDK 58 の標準の構成に合わせ、コードは `src/` に置く。
```
app/                         # Expo(expo-router)。Node 24
└── src/
    ├── app/                 # 画面(ファイルがそのまま画面になる)
    │   ├── (onboarding)/    # 呼び名 → 家族を作る / 招待コードで参加 / 引き継ぐ
    │   ├── (main)/          # メニュー(ホーム / 履歴 / 設定)。ネイティブのタブ
    │   │   ├── index.tsx    # ホーム(2人を並べる、「全員」ボタン)
    │   │   ├── history.tsx
    │   │   └── settings.tsx # 子ども、メンバー、招待、引き継ぎ、削除
    │   └── invite/[code].tsx # 招待リンクから開いたとき
    ├── components/
    │   ├── pages/           # 画面ごとのコンポーネント(Home, History, Settings など)
    │   └── FeedButton/      # 複数の画面で使う部品(index.tsx / presenter.tsx / hooks.ts)
    ├── constants/theme.ts   # 色・文字・大きさ(5.4)
    ├── lib/
    │   ├── api/             # API の型・クライアント
    │   ├── auth.ts          # トークンの保存・読み出し(expo-secure-store)
    │   ├── time.ts          # server_time による補正
    │   └── retry.ts         # 再送ロジック
    └── hooks/               # useDashboard(ポーリング), useFeed(楽観的更新)
```
- **コンポーネントの書き方**
  - 1つのコンポーネントを1つのディレクトリ(パスカルケース)にし、次のファイルに分ける。外からは、ディレクトリ(`index.tsx`)だけを読み込む。

    | ファイル | 役割 |
    |---|---|
    | `hooks.ts` | データの取得、状態、ビジネスロジック。`useXxx` を返す。ロジックがなければ置かない |
    | `presenter.tsx` | 表示だけ。props を受け取って描画する(`XxxPresenter`)。API を呼ばない |
    | `index.tsx` | hooks を呼び、結果を presenter に渡す(`Xxx`)。読み込み中・空のときに何を出すかも、ここで決める |
  - presenter が使ってよいフックは、**表示のためのものだけ**(`useTheme`、セーフエリアなど)。データや状態を扱うフックは hooks.ts に置く。
  - そのコンポーネントの中だけで使う子は、サブディレクトリに置く。複数の画面で使うものは `components/` の直下に置く。
  - 複数のコンポーネントで共有するロジック(`useDashboard` など)は `src/hooks/`、React に依存しない計算(経過時間など)は `src/lib/` に置き、hooks.ts から組み合わせる。
  - `StyleSheet` は presenter.tsx の末尾に置く。
  - `src/app/` の画面のファイルは、`components/pages/` のコンポーネントを `export { Home as default } from '@/components/pages/Home';` のように渡すだけにする。`_layout.tsx` は画面の構成(タブ、ガード、書体の読み込み)だけを持つ。
  - テスト: hooks.ts は `renderHook` で、presenter は props を渡して描画して確かめる(API を偽装せずに表示を試せる)。
- CI では、ESLint、型検査、Jest に加えて、iOS / Android 向けに JS をまとめられること(`expo export`)を確かめる。ネイティブのビルドは EAS で行う。

### 5.2 状態管理
- サーバーの状態は、**TanStack Query** で扱う(ポーリング、楽観的更新、再取得)。
- 画面固有の状態以外に、グローバルな状態管理ライブラリは入れない。

### 5.3 アプリ固有の扱い
- **トークンの保存**: `expo-secure-store`(iOS は Keychain、Android は Keystore)。AsyncStorage には置かない。ロック中でも読める `AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY` にする(後で足すロック画面のボタンのため。機種変更は引き継ぎコードで行うので、バックアップでは移さない)。
- **画面の切り替え**: 起動時にトークンと `GET /v1/me` を読み、家族に入っていればホーム、そうでなければ初回ガイドを出す(`Stack.Protected`)。家族を作る・参加する・引き継ぐと、自分の情報が変わり、自動でホームに切り替わる。`GET /v1/me` が 401 なら(他の端末へ引き継いだ など)、トークンを捨てて初回ガイドに戻す。通信できなければ「もう一度」を出し、トークンは消さない。
- **利用者を作る時機**: 初回ガイドで呼び名を入れたとき(`POST /v1/accounts` → `PATCH /v1/me`)。起動しただけでは作らない。
- **初回ガイドの流れ**: 呼び名 → はじめかた → 家族をつくる(家族名と子ども。`POST /v1/families` でまとめて作る)→ パートナーを招待 → ホーム。家族を作った後も、招待の画面を閉じるまでは初回ガイドに留める(画面の中だけの状態。アプリを閉じれば、次はホームから始まる)。招待コードで参加する場合は、コード → 家族名と招待した人の確認 → 参加でホームに切り替わる。
  - 家族のタイムゾーンは、端末のもの(`Intl`)を送る。
  - 招待は、共有のシート(`Share`)で、コードを含む文面を送る。リンク(`EXPO_PUBLIC_WEB_URL` + `/invite/<コード>`)は、Web の受け口を用意するまで(4週目)入れない。
  - 子どもの生年月日といつもの種類は、初回ガイドでは聞かない(どちらも任意・既定ありのため。設定で変える)。手数を減らして、早く記録を始められるようにする。
- **Expo は Docker に入れない**: シミュレーターの起動(Xcode)、ファイルの変更の監視、実機からの接続が、Mac の上で動かす前提のため。`npm run dev` で、API の起動と合わせて1つのコマンドにする。
- **API の場所**: 本番はビルド時の `EXPO_PUBLIC_API_URL`。開発中は、開発サーバー(Metro)と同じ Mac の `:3001` を使う(実機からも届くように、Metro の IP を使う)。
- **ポーリング**: アプリが前面にある間だけ5秒ごと(`AppState` で、背面に回ったら止める)。前面に戻ったら、すぐに取得する。
- **招待リンク**: `https://<ドメイン>/invite/<コード>` を、ユニバーサルリンク(iOS)/ アプリリンク(Android)でアプリに渡す。アプリが入っていなければ、Web の受け口がストアへ案内する。
- **配布**: EAS Build で作り、TestFlight と Google Play の内部テストで、まず家族に配る。軽微な修正は EAS Update(OTA)で出す。
- **ホームの記録の重ね方**: 画面に出す記録は、サーバーの内容(ポーリング)に、この端末の操作(送信中・未送信の記録、取り消し、種類の変更)を重ねて作る(`src/lib/home-view.ts`)。ポーリングの応答が操作より先に届いても、押した記録が消えたり、取り消した記録が戻ったりしないようにするため。
  - 記録の時刻は、押した瞬間の端末の時刻に、`server_time` から求めた時計のずれを足したもの。端末の時計が2分以上進んでいても、422 にならないようにする。
  - 送信中に取り消したら、応答を待ってから消す。未送信のまま取り消したら、届いていた場合に備えて、同じ `client_request_id` で送り直してから消す(冪等なので、二重には記録されない)。
  - ポーリングは、アプリが前面にあり、ホームを表示していて、操作が5分以内にあったときだけ行う。止めていた間に変化があれば、再開したときにすぐ取り直す。
- **401 の扱い**: どの API で 401 になっても、自分の情報(`GET /v1/me`)を取り直す。そこでも 401 なら、トークンを捨てて初回ガイドに戻す。
- **端末ごとの設定**: 「押したら量の入力を開く」は、端末のストレージ(AsyncStorage。秘密情報ではないため)に置く。
- **MVP の後**: ウィジェット(iOS は WidgetKit。Swift のコードが必要)、プッシュ通知。

### 5.4 見た目の基本
画面ごとの要件は [ui-brief.md](ui-brief.md)。デザイン案は Claude のデザイン(非公開)で作り、決まった値をここに残す。

| 項目 | 昼 | 夜 |
|---|---|---|
| 背景 | `#FBF5EF`(ミルクのようなベージュ) | `#2A211F`(ココア) |
| 面(カード) | `#FFFFFF` | `#3A2E2B` |
| 文字 | `#4A3A35` | `#F6EBE4` |
| 補足の文字 | `#7D665D` | `#C9B4AA` |
| アクセント(ロゴ、「全員」ボタン) | `#A8475F`(ローズ) | `#F2A7B8` |
| 淡いアクセント(上部の帯など) | `#FBE3E8` | `#3A2A2C` |
| 知らせ(重複など) | 背景 `#FFF1D6` / 文字 `#5E400E` | 背景 `#4A3A1E` / 文字 `#FFE3B0` |
| 区切り線 | `#EADBD0` | `#4E3F3B` |

子どもの色(ボタンの背景 / 文字)。明るさにも差をつけ、色だけに頼らず、位置と名前でも区別する:

| 名前 | 昼 | 夜 |
|---|---|---|
| `blue` | `#79A6DC` / `#263A55` | `#7FA6DA` / `#1F2C40` |
| `pink` | `#F7BCCA` / `#6E2A3C` | `#F6B9C7` / `#5A2232` |
| `green` | `#8CCBA6` / `#1F4A33` | `#8CC7A3` / `#183A28` |
| `orange` | `#F4B98A` / `#5E3413` | `#F0B585` / `#4A280E` |
| `purple` | `#B9A3DE` / `#3B2A5C` | `#B5A0DA` / `#2E2148` |
| `yellow` | `#F2D78A` / `#5A4510` | `#EDD285` / `#463509` |

- 文字と背景の組み合わせは、すべて WCAG AA(4.5:1)以上にする。アプリのテストで確かめる(`src/constants/__tests__/theme.test.ts`)。
- 文字: 見出しと数字は **Zen Maru Gothic**(500 と 700 だけをアプリに入れる)。本文は **OS の標準の書体**(iOS はヒラギノ、Android は Noto Sans CJK)。Noto Sans JP は1つの太さで 5.5MB あり、アプリが重くなるため入れない(Android の標準とほぼ同じ書体でもある)。
- 授乳ボタンの高さ: 1人なら 132px、2人なら 104px、3〜4人なら 72px(各行の右)。「全員」ボタンは 64px。押せる部分は最小 44px。
- イラスト: 顔のついたミルクのしずく(マスコット)と、子どもの顔のアイコン。SVG で持つ。絵文字は使わない。

## 6. セキュリティ・プライバシー

| 観点 | 対策 |
|---|---|
| 通信 | 本番は TLS のみ。HSTS を有効にする。 |
| 認証 | 匿名アカウント。メールもパスワードも持たない。セッションのトークンは256ビットの乱数で、保存はハッシュのみ。招待コード・引き継ぎコードは期限つき・1回限り・回数制限つきで、保存は HMAC のみ。 |
| セッション | トークンは端末の安全な保管場所にだけ置く。引き継ぎで、他のセッションを失効させる。設定から他の端末を失効できる。 |
| CSRF / CORS | Cookie を使わないため CSRF は対象外。CORS は許可しない。 |
| 認可 | 家族単位のスコープ。他家族のリソースは 404。 |
| 入力 | Strong Parameters、DB 制約(CHECK、NOT NULL、FK)。 |
| 回数制限 | 利用者の作成、招待の受諾、引き継ぎを制限する。 |
| ログ | 子どもの名前、トークン、招待コード・引き継ぎコードをログに出さない(`filter_parameters`)。 |
| 依存関係 | Brakeman、bundler-audit、Dependabot を CI で実行。 |
| データ削除 | アカウント・家族の削除は物理削除。バックアップの保持期間を明記する。 |
| 秘匿情報 | `master.key` や `.env` をコミットしない。 |

## 7. テスト戦略

| 層 | 内容 |
|---|---|
| モデル | 検証、スコープ、制約(上限人数、期限、一意性) |
| リクエスト | 全エンドポイントの正常系・異常系・**他の家族からのアクセス(404)** |
| 冪等性 | 同じ `client_request_id` の再送、**並行する同一リクエスト**で1件だけ作られること |
| トランザクション | 「全員」で一部が失敗したとき、何も残らないこと |
| 認証 | 失効したトークン、期限切れ・使用済み・誤ったコード、回数制限、引き継ぎ後に古い端末が 401 になること |
| アプリ | 経過時間の計算、再送ロジックの単体テスト(Jest)。主要フローの E2E は Maestro を検討 |
| CI | RuboCop、Brakeman、bundler-audit、Minitest、ESLint、tsc、build |

## 8. インフラ・運用

| 項目 | 方針 |
|---|---|
| 環境 | 開発(Docker Compose + Expo の開発ビルド)、本番(Fly.io + Neon) |
| 本番の構成(第一候補) | api を Fly.io(Docker、東京)で動かし、PostgreSQL は Neon の無料プランを使う。web(静的)は Cloudflare Pages に置く。アプリは EAS Build で作り、TestFlight / 内部テストで配る。**Neon の東京リージョンの有無、Fly の東京の料金を確認したうえで、週3のデプロイ前に最終決定する** |
| 本番DBの前提 | アプリは Neon の接続プーラー(PgBouncer のトランザクションモード)経由で `DATABASE_URL` に接続し、`prepared_statements: false` にする。マイグレーションは advisory lock を使うため、直接接続(`DIRECT_DATABASE_URL`)で流す。本番のDBは primary の1つだけで、cache・cable・queue の別DBは使わない(Solid Cache / Queue / Cable、Action Mailer、Active Job は外した) |
| 設定 | 環境変数で注入。秘匿情報は、ホスティングの Secrets に置く |
| マイグレーション | デプロイのたびに、Fly の `release_command`(`bin/release`)で1回だけ流す。サーバーの起動では流さない(止まったマシンが起きるたびに流すと、起動が遅くなり、DB も起こすため)。破壊的変更は2段階で行う |
| API のマシン | 1台(回数制限をメモリに持つため。4.7)。使われていない間は `suspend` で止め、リクエストで起こす。`/up` は DB に触れないため、ヘルスチェックで DB は起きない |
| 利用者の IP | Fly のプロキシが付ける `X-Forwarded-For` から、Rails の既定の信頼するプロキシ(プライベートアドレス)で取る。デプロイ後に、ログの `Started ... for <IP>` が利用者の IP になっていることを確かめる |
| バックアップ | Neon の無料プランで復元できるのは6時間まで(要確認)。**定期的なダンプ(`pg_dump`)を、GitHub Actions で取り、別の場所へ保管する**。保管期間は90日以内とする。復元手順を README に残し、実際に復元を試す |
| 定期実行 | GitHub Actions の定期実行(1日1回)で、バックアップの後に `bin/rails maintenance:cleanup` を動かす(ADR 0004)。最後に成功した日時を監視する |
| 監視 | ヘルスチェック(`/up`)、エラー通知(Sentry など。無料枠)。個人情報を送らない設定にする |
| ログ | 構造化ログ(JSON)。個人情報を含めない |

## 9. マイルストーン

| 週 | 内容 | 完了の目安 |
|---|---|---|
| 1 | 土台(完了)、データモデル、匿名アカウントと引き継ぎ、**Neon の停止後の応答時間の計測**、Apple Developer の登録 | API で利用者を作り、引き継げる。計測結果を ADR に残す |
| 2 | 家族、子ども、招待、授乳記録 API(冪等性・取り消し・重複警告) | 夫婦で同じ家族に参加し、記録できる(API のテストが通る) |
| 3 | Expo のアプリ(初回ガイド、ホーム、ポーリング、楽観的更新、再送)、API のデプロイ(Fly.io + Neon) | 実機でワンタップ記録ができる |
| 4 | TestFlight / 内部テストで配布、招待リンク(ユニバーサルリンク) | **夫婦で実際に使い始める**(ADR 0002 の期限のゲート) |
| 5 | 履歴・修正、設定、引き継ぎの画面、データ削除、90日の自動削除 | 一通りの機能が揃う |
| 6 | ストア申請の準備(プライバシー申告、ポリシー、スクリーンショット)、記事化 | 申請できる状態になる |

## 10. 未決事項
spec.md の未決事項に加えて、設計上の論点:

| # | 論点 | 暫定 |
|---|---|---|
| 1 | ID は UUID v7 か、標準の UUID v4 か | **決定**: v4。v7 は作成時刻が ID に含まれるため(2.2) |
| 2 | テストは RSpec か Minitest か | **決定**: Rails 標準の Minitest |
| 3 | アプリの E2E テスト(Maestro など)をどこまで入れるか | MVP では単体テストのみ。主要フローが固まったら検討 |
| 4 | OpenAPI をコードから生成するか、手書きか | rswag などによる生成を検討 |
| 5 | 本番のホスティング | 第一候補は Fly.io + Neon(無料)。週3のデプロイ前に、地域と料金を確認して最終決定 |
| 6 | DB(Neon 無料)のスリープへの対処 | **決定**: 画面を開いたときのDB先読み、楽観的更新、冪等な再送で吸収する。**週1〜2で、停止後の最初の応答時間を実測**し、許容できなければ有料プラン(常時起動)へ切り替える |
| 7 | 記録がない家族の古いデータの扱い | **決定**: 1日1回の掃除で、記録が止まった家族の古い記録も消す(ADR 0004) |
| 8 | オーナーが端末を失ったとき | メンバーはオーナーを外せないため、古いオーナーが家族に残り続ける。一定期間使われていないオーナーを、メンバーが外せるようにするかを、後で検討 |
