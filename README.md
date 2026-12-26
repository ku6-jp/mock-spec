# mock-spec

HTMLモックを画面仕様書にするライブラリです。YAMLに書いた仕様を、モックの上に重ねて表示します。

![仕様パネルを開いたログイン画面](docs/images/screenshot.png)

- モックの要素に仕様アイコンが付き、クリックするとその要素の仕様を表示します(仕様パネル)
- 画面の仕様を表で一覧できます(一覧パネル)
- 仕様はYAMLなので、gitで変更履歴を追えます
- 閲覧に必要なのはブラウザだけです。HTMLファイルを直接開いても動きます

## サンプルを見る

このリポジトリを取得し、[examples/login/mock/login.html](examples/login/mock/login.html) をブラウザで開いてください。画面右下のボタンで操作します。

| ボタン | 動き |
|---|---|
| 一覧 | 一覧パネルを開閉する。行をクリックすると、対象の要素を強調する。表示位置は、パネルの「上に移す」「下に移す」で切り替えられる |
| 全て開く / 全て閉じる | 仕様パネルをまとめて開閉する |
| 仕様 | 仕様アイコンの表示/非表示を切り替える |

`!` のアイコンは、仕様書に書かれていない要素を表します。

## インストール

YAMLを変換するCLI `mock-spec` を使います。動作対象はLinux(x64)で、WindowsではWSLを使ってください。

[Releases](../../releases/latest)から `mock-spec-linux-x64.tar.gz` をダウンロードし、展開した実行ファイルをPATHの通ったフォルダに置きます。

```sh
tar -xzf mock-spec-linux-x64.tar.gz
mkdir -p ~/.local/bin
cp mock-spec-linux-x64/mock-spec ~/.local/bin/
mock-spec --version
```

<details>
<summary>ソースからビルドする場合</summary>

Rust(最新の安定版)、Node.js、npmが必要です。

```sh
cd web && npm ci && npm run build && cd ..
cargo install --path cli
```

</details>

## 使い方

### 1. モックの要素にキーを付ける

`data-spec` 属性でキーを付け、画面の仕様を読み込む `<script>` を1つ書きます。

```html
<script src="spec/login.js"></script>

<button data-spec="login-button">ログイン</button>
```

### 2. 仕様をYAMLに書く

1画面につき1ファイルとし、`specs/login.yaml` のように置きます。ファイル名が、出力されるJavaScriptの名前になります。

```yaml
screen:
  name: ログイン画面
  description: 会員がログインするための画面。

elements:
  login-button:
    description: |
      押下すると認証を行う。

      - 失敗時はエラーを表示する
    種別: ボタン
```

| 項目 | 内容 |
|---|---|
| `name` | 名称。`screen` では必須。要素では省略でき、書いても画面には表示されない |
| `description` | 説明。Markdownで書ける |
| その他 | 「種別」など自由に追加できる。一覧パネルでは列になる。並び順は[設定ファイル](#項目の並び順と表示)で指定できる |

### 3. 変換する

```sh
mock-spec build specs --out mock/spec
```

`--out` には、HTMLの `<script>` から参照するフォルダを指定します。`--watch` を付けると、YAMLを保存するたびに変換します。変換後は、ブラウザを再読み込みしてください。

### 4. 渡す

モックのフォルダを、出力されたJavaScriptごと渡します。受け取った人は、HTMLを開くだけで仕様を見られます。

## 複数の画面で使う要素

ヘッダーなどの仕様は `specs/_common.yaml` に書きます。同じキーの要素がある画面では、画面ごとのYAMLに何も書かなくても表示されます。

```yaml
elements:
  site-logo:
    description: 押下するとトップ画面へ遷移する。
    種別: リンク
    活性条件: 常に活性
```

画面によって内容が異なる場合は、画面のYAMLに `extends` と、異なる項目だけを書きます。

```yaml
elements:
  site-logo:
    extends: site-logo
    活性条件: 常に非活性
```

`extends` を書かずに共通ファイルと同じキーを使うと、変換時にエラーになります。

## サブフォルダに分ける

画面が多い場合は、YAMLをサブフォルダに分けられます。出力先も同じ構成になります。

| YAML | 出力 |
|---|---|
| `specs/login.yaml` | `mock/spec/login.js` |
| `specs/admin/users.yaml` | `mock/spec/admin/users.js` |

サブフォルダにも `_common.yaml` と `_config.yaml` を置けます。上の階層のものに重ねて、そのフォルダ以下の画面に適用されます。異なる項目だけを書いてください。

```yaml
# specs/admin/_common.yaml
elements:
  site-logo:
    description: 押下すると管理画面のトップへ遷移する。
```

この例では、`種別` や `活性条件` は `specs/_common.yaml` のものが残ります。画面ごとのYAMLと違い、`extends` は不要です。

## 項目の規則

`specs/_config.yaml` で、プロジェクトごとの規則を指定できます。違反があると、変換時にエラーになります。

```yaml
elements:
  種別:
    required: true
    values: [テキスト入力, ボタン, リンク]
  最大文字数:
    required_when:
      種別: [テキスト入力]
```

| 規則 | 意味 |
|---|---|
| `required: true` | 必ず書く |
| `required_when` | ほかの項目が、指定したいずれかの値の場合は必ず書く。複数の項目を指定した場合は、すべて満たすとき |
| `values` | 書ける値を、指定したもののいずれかに限る |

画面全体の情報に規則を付けるときは、`elements` の代わりに `screen` の下に書きます。

## 項目の並び順と表示

同じ `specs/_config.yaml` で、項目の並び順と、表示する場所も指定できます。

```yaml
elements:
  種別:
    order_in_list: 10
    order_in_popup: 10
  必須:
    order_in_list: 20
    order_in_popup: 20
  description:
    order_in_list: 30
  備考:
    hide_in_list: true
```

| 設定 | 意味 |
|---|---|
| `order_in_list` | 一覧パネルでの並び順(整数)。小さいものから並ぶ |
| `order_in_popup` | 仕様パネルでの並び順(整数)。小さいものから並ぶ |
| `hide_in_list: true` | 一覧パネルに表示しない |
| `hide_in_popup: true` | 仕様パネルに表示しない |

並び順を省略した項目は、指定した項目の後ろに項目名の文字コード順で並びます。`description` だけは、省略すると先頭に表示されます。

`screen` の項目には、`order_in_list` と `hide_in_list` を指定できます。

> [!NOTE]
> 一方だけで隠した項目は、出力されたJavaScriptに残ります。見せたくない内容には、`hide_in_list` と `hide_in_popup` の両方を指定してください。両方を指定した項目は出力されません。

## 対応ブラウザ

Chromeの最新版で動作を確認しています。Edge、Firefox、Safariの最新版も対象ですが、動作は未確認です。

## 開発

| フォルダ | 内容 |
|---|---|
| `cli/` | YAMLを検証して変換するCLI(Rust) |
| `web/` | モックに仕様を表示するライブラリ(TypeScript)。ビルド結果はCLIに内蔵される |
| `examples/` | サンプル |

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

### リリース

1. `cli/Cargo.toml` の `version` を上げ、`cargo check --manifest-path cli/Cargo.toml` で `Cargo.lock` に反映して、PRで `main` に取り込む
2. 取り込んだ後の `main` に、同じバージョンのタグを付けてpushする

   ```sh
   git switch main && git pull
   git tag v0.1.0   # cli/Cargo.toml の version に合わせる
   git push origin v0.1.0
   ```

テストに通ると、実行ファイルがReleasesに公開されます。

要件と決定事項は [docs/requirements.md](docs/requirements.md) にあります。

## 公開について

作者とその仲間が利用しやすいように公開しています。積極的に配布する予定はありませんが、[0BSDライセンス](LICENSE)のもとで自由に使えます。
