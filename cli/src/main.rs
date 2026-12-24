mod config;
mod spec;
mod watch;

use std::{
    fs,
    path::{Path, PathBuf},
    process::ExitCode,
};

use anyhow::{Context, Result, anyhow, bail};
use clap::{Parser, Subcommand};
use config::Config;
use spec::{Common, Spec};

/// 表示用ライブラリ。web/ でビルドしたものを実行ファイルに内蔵する。
const LIBRARY: &str = include_str!("../../web/dist/mock-spec.js");
const LIBRARY_NAME: &str = "mock-spec";
/// 共通ファイルの名前(拡張子を除く)
const COMMON_NAME: &str = "_common";
/// 設定ファイルの名前(拡張子を除く)
const CONFIG_NAME: &str = "_config";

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
        /// 終了せずに監視を続け、YAMLが変わるたびに変換する
        #[arg(long)]
        watch: bool,
    },
}

fn main() -> ExitCode {
    let Command::Build { specs, out, watch } = Cli::parse().command;
    if watch {
        watch::run(&specs, || {
            let _ = run(&specs, &out);
        });
    }
    run(&specs, &out)
}

fn run(specs: &Path, out: &Path) -> ExitCode {
    match build(specs, out) {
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
    let mut files = yaml_files(specs)?;
    let mut take = |name: &str| {
        let i = files
            .iter()
            .position(|path| path.file_stem().is_some_and(|stem| stem == name))?;
        Some(files.remove(i))
    };
    let config = match take(CONFIG_NAME) {
        Some(path) => Config::parse(&read(&path)?).map_err(|e| invalid(&located(&path, &e)))?,
        None => Config::default(),
    };
    let common = match take(COMMON_NAME) {
        Some(path) => {
            Common::parse(&read(&path)?, &config).map_err(|e| invalid(&located(&path, &e)))?
        }
        None => Common::default(),
    };

    let mut screens = Vec::new();
    let mut errors = Vec::new();
    for path in &files {
        let name = path
            .file_stem()
            .unwrap_or_default()
            .to_string_lossy()
            .into_owned();
        if name == LIBRARY_NAME {
            errors.push(format!(
                "{}: 表示用ライブラリと同じ名前は使えません",
                path.display()
            ));
            continue;
        }
        match Spec::parse(&read(path)?, &common, &config) {
            Ok(spec) => screens.push((name, spec.to_javascript())),
            Err(e) => errors.extend(located(path, &e)),
        }
    }
    if !errors.is_empty() {
        return Err(invalid(&errors));
    }
    if screens.is_empty() {
        bail!("{} に画面のYAMLファイルがありません", specs.display());
    }

    fs::create_dir_all(out).with_context(|| out.display().to_string())?;
    for (name, js) in &screens {
        write(&out.join(format!("{name}.js")), js)?;
    }
    write(&out.join(format!("{LIBRARY_NAME}.js")), LIBRARY)?;
    Ok(screens.len())
}

fn invalid(errors: &[String]) -> anyhow::Error {
    anyhow!("YAMLに誤りがあります\n{}", errors.join("\n"))
}

fn located(path: &Path, errors: &[String]) -> Vec<String> {
    errors
        .iter()
        .map(|e| format!("{}: {e}", path.display()))
        .collect()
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

fn read(path: &Path) -> Result<String> {
    fs::read_to_string(path).with_context(|| path.display().to_string())
}

fn write(path: &Path, content: &str) -> Result<()> {
    fs::write(path, content).with_context(|| path.display().to_string())
}
