# ゴクゴク アプリ

React Native(Expo SDK 58、expo-router)。設計は [design.md 5章](../docs/design.md)、画面の要件は [ui-brief.md](../docs/ui-brief.md)。

```sh
npm install          # Node 24(.node-version)
npx expo start       # 開発サーバー
npm run lint
npm run typecheck
npm test
```

## 配布(TestFlight)

本番の API の場所(`https://gokugoku-api.skido.dev`)は、コードに直接書いてある(`src/lib/api/config.ts`)。OTA の更新でも同じ住所を使うため、環境変数にはしない。

初回だけ(Apple Developer Program への登録が要る):

```sh
npx eas-cli login
npx eas-cli init     # Expo のプロジェクトを作り、app.json に projectId を書き込む(コミットする)
```

ビルドと TestFlight への提出(証明書と App Store Connect のアプリは、聞かれるままに EAS に作らせる):

```sh
npx eas-cli build --platform ios --profile production
npx eas-cli submit --platform ios --latest
```

ビルド番号は EAS が上げる(`appVersionSource: remote`)。TestFlight で、家族を内部テスターに加える。

## OTA の更新(EAS Update)

JavaScript と画像だけの変更は、ビルドし直さずに配れる。main に入れてから、main で出す:

```sh
npx eas-cli update --channel production --environment production --platform ios --message "変更の要約" --non-interactive
```

- `--environment`: `--non-interactive` のときは必須
- `--platform ios`: 付けないと Web 用の書き出しも始まり、Web 用の部品がなくて止まる。Android 版を配るようになったら、`--platform android` も出す
- 届くのは、ランタイムの版(`runtimeVersion` の fingerprint)が同じビルドだけ。ネイティブの部品や `app.json` を変えると版が変わるため、ビルドし直す。出した後の表示の `Runtime version` と、ビルドの版(`npx eas-cli build:list`)が同じか確かめる

受け取り方: アプリは起動のたびに後ろで新しい版を探してダウンロードし、次の起動で切り替える。アプリスイッチャーで完全に終了して開き、10秒ほど待ってから、もう一度完全に終了して開くと、新しい版で動く。
