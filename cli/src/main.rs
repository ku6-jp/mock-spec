mod spec;

use std::{
    fs,
    path::{Path, PathBuf},
    process::ExitCode,
};

use anyhow::{Context, Result, bail};
use clap::{Parser, Subcommand};
use spec::Spec;

/// 表示用ライブラリ。web/ でビルドしたものを実行ファイルに内蔵する。
const LIBRARY: &str = include_str!("../../web/dist/mock-spec.js");
const LIBRARY_NAME: &str = "mock-spec";

/// 仕様書(YAML)を、モックに表示するためのJavaScriptに変換する
#[derive(Parser)]
#[command(version)]
struct Cli {
    #[command(subcommand)]
    command: Command,
}

#[derive(Subcommand)]
enum Command {
    /// フォルダ内のYAMLをすべて変換する
    Build {
        /// 仕様書(YAML)のフォルダ
        specs: PathBuf,
        /// JavaScriptの出力先フォルダ
        #[arg(long)]
        out: PathBuf,
    },
}

fn main() -> ExitCode {
    let Command::Build { specs, out } = Cli::parse().command;
    match build(&specs, &out) {
        Ok(count) => {
            println!("{count}画面を変換しました: {}", out.display());
            ExitCode::SUCCESS
        }
        Err(e) => {
            eprintln!("エラー: {e:#}");
            ExitCode::FAILURE
        }
    }
}

/// 1つでも誤りがあれば、何も出力しない。
fn build(specs: &Path, out: &Path) -> Result<usize> {
    let mut screens = Vec::new();
    let mut errors = Vec::new();
    for path in yaml_files(specs)? {
        let name = path
            .file_stem()
            .unwrap_or_default()
            .to_string_lossy()
            .into_owned();
        if name == "_common" {
            errors.push(format!(
                "{}: 共通ファイルにはまだ対応していません",
                path.display()
            ));
            continue;
        }
        if name == LIBRARY_NAME {
            errors.push(format!(
                "{}: 表示用ライブラリと同じ名前は使えません",
                path.display()
            ));
            continue;
        }
        let yaml = fs::read_to_string(&path).with_context(|| path.display().to_string())?;
        match Spec::parse(&yaml) {
            Ok(spec) => screens.push((name, spec.to_javascript())),
            Err(e) => errors.extend(e.iter().map(|e| format!("{}: {e}", path.display()))),
        }
    }
    if !errors.is_empty() {
        bail!("仕様書に誤りがあります\n{}", errors.join("\n"));
    }
    if screens.is_empty() {
        bail!("{} にYAMLファイルがありません", specs.display());
    }

    fs::create_dir_all(out).with_context(|| out.display().to_string())?;
    for (name, js) in &screens {
        write(&out.join(format!("{name}.js")), js)?;
    }
    write(&out.join(format!("{LIBRARY_NAME}.js")), LIBRARY)?;
    Ok(screens.len())
}

fn yaml_files(dir: &Path) -> Result<Vec<PathBuf>> {
    let mut files = Vec::new();
    for entry in fs::read_dir(dir).with_context(|| dir.display().to_string())? {
        let path = entry?.path();
        match path.extension().and_then(|e| e.to_str()) {
            Some("yaml") => files.push(path),
            Some("yml") => bail!("{}: 拡張子は .yaml にしてください", path.display()),
            _ => {}
        }
    }
    files.sort();
    Ok(files)
}

fn write(path: &Path, content: &str) -> Result<()> {
    fs::write(path, content).with_context(|| path.display().to_string())
}
