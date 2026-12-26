//! 仕様書のフォルダの監視。

use std::{
    fs, io,
    path::{Path, PathBuf},
    thread,
    time::{Duration, SystemTime},
};

use crate::project;

const INTERVAL: Duration = Duration::from_millis(500);

/// YAMLの更新日時とサイズ。前回と比べて変更を見つける。
type Snapshot = Vec<(PathBuf, SystemTime, u64)>;

/// 最初に1回、その後はYAMLが変わるたびに `on_change` を呼ぶ。
///
/// OSの変更通知は、WSLから見たWindows側のフォルダなどで届かないことがあるため、定期的に調べる。
pub fn run(dir: &Path, on_change: impl Fn()) -> ! {
    // 変換中の変更を見逃さないよう、変換の前に状態を記録する
    let mut last = snapshot(dir).ok();
    on_change();
    println!("{} を監視しています(終了: Ctrl+C)", dir.display());
    loop {
        thread::sleep(INTERVAL);
        let current = snapshot(dir).ok();
        if current != last {
            last = current;
            println!("\n変更を検出しました");
            on_change();
        }
    }
}

fn snapshot(dir: &Path) -> io::Result<Snapshot> {
    let (files, folders) = project::entries(dir)?;
    let mut snapshot = Snapshot::new();
    for path in files {
        let meta = fs::metadata(&path)?;
        snapshot.push((path, meta.modified()?, meta.len()));
    }
    for folder in folders {
        snapshot.extend(self::snapshot(&folder)?);
    }
    Ok(snapshot)
}
