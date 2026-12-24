#!/bin/bash
#
# 配布物 dist/mock-spec-linux-x64.tar.gz を作る
#
# Linuxの種類やバージョンによらず動くよう、muslを静的リンクする。
# 実行ファイルに含まれるライブラリのライセンス文も同梱する。
#
set -euo pipefail
cd "$(dirname "$0")/.."

target=x86_64-unknown-linux-musl
name=mock-spec-linux-x64
manifest=cli/Cargo.toml

(cd web && npm ci && npm run build)
rustup target add "$target"
cargo build --release --locked --target "$target" --manifest-path "$manifest"

rm -rf "dist/$name"
mkdir -p "dist/$name/licenses"
cp "cli/target/$target/release/mock-spec" LICENSE README.md "dist/$name/"

# 実行時に使うライブラリだけを対象とする(ビルド時やテスト時だけのものは除く)
cargo tree --locked --manifest-path "$manifest" --target "$target" --edges normal,no-proc-macro \
  --prefix none --format '{p}' | sort -u | while read -r crate version _; do
  [ "$crate" = mock-spec ] && continue
  dir=$(cargo metadata --locked --format-version 1 --manifest-path "$manifest" |
    jq -r --arg n "$crate" --arg v "${version#v}" '.packages[] | select(.name == $n and .version == $v) | .manifest_path | rtrimstr("/Cargo.toml")')
  found=
  for file in "$dir"/{LICENSE,LICENCE,COPYING,NOTICE,UNLICENSE,license}*; do
    [ -f "$file" ] || continue
    cp "$file" "dist/$name/licenses/$crate-$(basename "$file")"
    found=1
  done
  [ -n "$found" ] || { echo "$crate $version のライセンス文が見つかりません" >&2; exit 1; }
done

tar -czf "dist/$name.tar.gz" -C dist "$name"
echo "dist/$name.tar.gz を作成しました"
