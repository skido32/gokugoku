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

本番の API の場所(`https://gokugoku-api.skido.dev`)は、コードに直接書いてある(`src/lib/api/config.ts`)。秘密ではなく、ビルドごとに変えないため、環境変数にはしない。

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

## OTA の更新は使わない

JavaScript だけの修正でも、ビルドし直して TestFlight に出す。OTA の更新(EAS Update)は、TestFlight の審査で Guideline 2.5.2 として断られたため、外した(`docs/design.md` 5.3「配布」)。
