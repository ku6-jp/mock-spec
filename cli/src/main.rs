mod config;
mod project;
mod spec;
mod watch;

use std::{
    fs,
    path::{Path, PathBuf},
    process::ExitCode,
};

use anyhow::{Context, Result};
use clap::{Parser, Subcommand};

/// 表示用ライブラリ。web/ でビルドしたものを実行ファイルに内蔵する。
const LIBRARY: &str = include_str!("../../web/dist/mock-spec.js");
const LIBRARY_NAME: &str = "mock-spec.js";

/// 仕様書(YAML)を、モックに表示するためのJavaScriptに変換する
#[derive(Parser)]
#[command(version)]
struct Cli {
    #[command(subcommand)]
    command: Command,
}

#[derive(Subcommand)]
enum Command {
    /// フォルダ内のYAMLを、サブフォルダも含めてすべて変換する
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
    let screens = project::load(specs)?;
    for screen in &screens {
        write(&out.join(&screen.path), &screen.javascript)?;
    }
    write(&out.join(LIBRARY_NAME), LIBRARY)?;
    Ok(screens.len())
}

fn write(path: &Path, content: &str) -> Result<()> {
    path.parent()
        .map_or(Ok(()), fs::create_dir_all)
        .and_then(|()| fs::write(path, content))
        .with_context(|| path.display().to_string())
}
