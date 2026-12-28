# 開発の手順

mock-specを開発する人向けの手順です。使い方は [README.md](README.md) を参照してください。

要件と決定事項は [docs/requirements.md](docs/requirements.md) にあります。

## フォルダ構成

| フォルダ | 内容 |
|---|---|
| `cli/` | YAMLを検証して変換するCLI(Rust) |
| `web/` | モックに仕様を表示するライブラリ(TypeScript)。ビルド結果はCLIに内蔵される |
| `examples/` | サンプル |

## ビルドとテスト

`web/` を変更したら、`npm run build` の後にCLIをビルドし直してください。

```sh
cd web && npm ci && npm run build && cd ..
cargo test --manifest-path cli/Cargo.toml
cargo run --manifest-path cli/Cargo.toml -- build examples/login/specs --out examples/login/mock/spec
```

ブラウザの自動テストは、`web/` で実行します。必要なライブラリは開発コンテナに入っています。

```sh
npx playwright install chromium --only-shell   # 初回だけ
npm test
```

PRを作成または更新すると、GitHub Actionsが同じテストを実行します。`main` への変更は、PRで取り込みます。

## リリース

1. `cli/Cargo.toml` の `version` を上げ、`cargo check --manifest-path cli/Cargo.toml` で `Cargo.lock` に反映して、PRで `main` に取り込む
2. 取り込んだ後の `main` に、同じバージョンのタグを付けてpushする

   ```sh
   git switch main && git pull
   git tag v0.1.0   # cli/Cargo.toml の version に合わせる
   git push origin v0.1.0
   ```

テストに通ると、実行ファイルがReleasesに公開されます。
