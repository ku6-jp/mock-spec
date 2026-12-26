//! 仕様書のフォルダ全体の読み込み。

use std::{
    fs, io,
    path::{Path, PathBuf},
};

use anyhow::{Context, Result, bail};

use crate::{
    LIBRARY_NAME,
    config::Config,
    spec::{Common, Spec},
};

/// 共通ファイルの名前
const COMMON_FILE: &str = "_common.yaml";
/// 設定ファイルの名前
const CONFIG_FILE: &str = "_config.yaml";

/// 変換した画面。
pub struct Screen {
    /// 出力先フォルダから見たパス
    pub path: PathBuf,
    pub javascript: String,
}

/// フォルダ内の仕様書を、サブフォルダも含めてすべて変換する。1つでも誤りがあれば、すべての誤りを返す。
pub fn load(root: &Path) -> Result<Vec<Screen>> {
    let mut loader = Loader {
        root,
        screens: Vec::new(),
        errors: Vec::new(),
    };
    loader.folder(root, 0, &Config::default(), &Common::default())?;
    if !loader.errors.is_empty() {
        bail!("YAMLに誤りがあります\n{}", loader.errors.join("\n"));
    }
    if loader.screens.is_empty() {
        bail!("{} に画面のYAMLファイルがありません", root.display());
    }
    Ok(loader.screens)
}

/// フォルダ直下のYAMLファイルとサブフォルダを、それぞれ名前順に返す。
pub fn entries(dir: &Path) -> io::Result<(Vec<PathBuf>, Vec<PathBuf>)> {
    let (mut files, mut folders) = (Vec::new(), Vec::new());
    for entry in fs::read_dir(dir)? {
        let entry = entry?;
        let path = entry.path();
        if entry.file_type()?.is_dir() {
            if !entry.file_name().to_string_lossy().starts_with('.') {
                folders.push(path);
            }
        } else if path.extension().is_some_and(|e| e == "yaml" || e == "yml") {
            files.push(path);
        }
    }
    files.sort();
    folders.sort();
    Ok((files, folders))
}

struct Loader<'a> {
    root: &'a Path,
    screens: Vec<Screen>,
    errors: Vec<String>,
}

impl Loader<'_> {
    /// 上の階層の設定と共通の仕様に、このフォルダのものを重ねてから、画面とサブフォルダを読み込む。
    fn folder(&mut self, dir: &Path, depth: usize, config: &Config, common: &Common) -> Result<()> {
        let (files, folders) = entries(dir).with_context(|| dir.display().to_string())?;
        if let Some(path) = files
            .iter()
            .find(|p| p.extension().is_some_and(|e| e == "yml"))
        {
            bail!("{}: 拡張子は .yaml にしてください", path.display());
        }
        let config_path = dir.join(CONFIG_FILE);
        let common_path = dir.join(COMMON_FILE);

        let mut config = config.clone();
        if files.contains(&config_path)
            && let Err(e) = config.merge(&read(&config_path)?)
        {
            // 設定や共通の仕様に誤りがあると、画面の誤りを正しく判定できないため、先へ進まない
            self.report(&config_path, e);
            return Ok(());
        }
        let mut common = common.clone();
        let mut own_keys = Vec::new();
        if files.contains(&common_path) {
            match common.merge(&read(&common_path)?) {
                Ok(keys) => own_keys = keys,
                Err(e) => {
                    self.report(&common_path, e);
                    return Ok(());
                }
            }
        }
        let violations = common.check(&config);
        if !violations.is_empty() {
            for (key, e) in violations {
                // 上の階層の仕様が、このフォルダの設定に反している場合は、設定ファイルの側を示す
                let path = if own_keys.contains(&key) {
                    &common_path
                } else {
                    &config_path
                };
                self.report(path, [format!("elements.{key}: {e}")]);
            }
            return Ok(());
        }

        for path in &files {
            if *path != config_path && *path != common_path {
                self.screen(path, depth, &config, &common)?;
            }
        }
        for folder in &folders {
            self.folder(folder, depth + 1, &config, &common)?;
        }
        Ok(())
    }

    fn screen(
        &mut self,
        path: &Path,
        depth: usize,
        config: &Config,
        common: &Common,
    ) -> Result<()> {
        let out = path
            .strip_prefix(self.root)
            .expect("画面は必ずフォルダ内にある")
            .with_extension("js");
        if out == Path::new(LIBRARY_NAME) {
            self.report(path, ["表示用ライブラリと同じ名前は使えません".to_string()]);
            return Ok(());
        }
        match Spec::parse(&read(path)?, common, config) {
            Ok(spec) => self.screens.push(Screen {
                path: out,
                javascript: spec.to_javascript(&format!("{}{LIBRARY_NAME}", "../".repeat(depth))),
            }),
            Err(e) => self.report(path, e),
        }
        Ok(())
    }

    fn report(&mut self, path: &Path, errors: impl IntoIterator<Item = String>) {
        self.errors.extend(
            errors
                .into_iter()
                .map(|e| format!("{}: {e}", path.display())),
        );
    }
}

fn read(path: &Path) -> Result<String> {
    fs::read_to_string(path).with_context(|| path.display().to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    /// テスト用のフォルダを作って読み込む。
    fn load_files(name: &str, files: &[(&str, &str)]) -> Result<Vec<Screen>> {
        let root = std::env::temp_dir().join(format!("mock-spec-{}-{name}", std::process::id()));
        for (path, yaml) in files {
            let path = root.join(path);
            fs::create_dir_all(path.parent().unwrap()).unwrap();
            fs::write(path, yaml).unwrap();
        }
        let result = load(&root);
        fs::remove_dir_all(&root).unwrap();
        result
    }

    fn error(name: &str, files: &[(&str, &str)]) -> String {
        load_files(name, files).err().unwrap().to_string()
    }

    const SCREEN: &str = "screen: {name: x}";

    #[test]
    fn サブフォルダも同じ構成で出力する() {
        let screens = load_files(
            "nested",
            &[
                ("a.yaml", SCREEN),
                ("sub/b.yaml", SCREEN),
                ("sub/deep/mock-spec.yaml", SCREEN),
                (".hidden/c.yaml", "誤り"),
            ],
        )
        .unwrap();
        let paths: Vec<_> = screens.iter().map(|s| s.path.to_str().unwrap()).collect();
        assert_eq!(paths, ["a.js", "sub/b.js", "sub/deep/mock-spec.js"]);
        assert!(screens[0].javascript.contains("URL(\"mock-spec.js\""));
        assert!(screens[1].javascript.contains("URL(\"../mock-spec.js\""));
        assert!(screens[2].javascript.contains("URL(\"../../mock-spec.js\""));
    }

    #[test]
    fn 共通の仕様は上の階層のものに項目単位で重ねる() {
        let screens = load_files(
            "common",
            &[
                (
                    "_common.yaml",
                    "elements: {logo: {description: 上の説明, 条件: 上の条件}}",
                ),
                ("a.yaml", SCREEN),
                (
                    "sub/_common.yaml",
                    "elements: {logo: {条件: 下の条件}, menu: {種別: 下だけ}}",
                ),
                ("sub/b.yaml", SCREEN),
                ("sub/deep/c.yaml", SCREEN),
                ("tail/d.yaml", SCREEN),
            ],
        )
        .unwrap();
        let has = |i: usize, text: &str| screens[i].javascript.contains(text);
        for i in [1, 2] {
            assert!(has(i, "上の説明") && has(i, "下の条件") && has(i, "下だけ"));
            assert!(!has(i, "上の条件"));
        }
        // 上の階層や、隣のフォルダには影響しない
        for i in [0, 3] {
            assert!(has(i, "上の条件") && !has(i, "下の条件") && !has(i, "下だけ"));
        }
    }

    #[test]
    fn 設定も上の階層のものに重ねる() {
        let e = error(
            "config",
            &[
                (
                    "_config.yaml",
                    "elements: {種別: {required: true, values: [甲]}}",
                ),
                ("a.yaml", "screen: {name: x}\nelements: {p: {種別: 乙}}"),
                ("sub/_config.yaml", "elements: {種別: {values: [乙]}}"),
                (
                    "sub/b.yaml",
                    "screen: {name: x}\nelements: {q: {種別: 乙}, r: {}, s: {種別: 甲}}",
                ),
            ],
        );
        assert_eq!(e.lines().count(), 4, "{e}");
        assert!(e.contains("elements.p: 「種別」に「乙」"), "{e}");
        assert!(e.contains("elements.r: 「種別」がありません"), "{e}");
        assert!(e.contains("elements.s: 「種別」に「甲」"), "{e}");
    }

    #[test]
    fn 誤りのあるファイルを示す() {
        let e = error(
            "blame",
            &[
                ("_common.yaml", "elements: {logo: {種別: x}}"),
                ("one/_config.yaml", "elements: {備考: {required: true}}"),
                ("two/_config.yaml", "elements: {備考: {required: true}}"),
                ("two/_common.yaml", "elements: {logo: {種別: y}}"),
                ("three/_common.yaml", "elements: {logo: {extends: a}}"),
                ("four/_config.yaml", "elements: {備考: {values: []}}"),
            ],
        );
        for expected in [
            "one/_config.yaml: elements.logo",
            "two/_common.yaml: elements.logo",
            "three/_common.yaml: elements.logo",
            "four/_config.yaml: elements.備考",
        ] {
            assert!(e.contains(expected), "{e}");
        }
        assert!(error("library", &[("mock-spec.yaml", SCREEN)]).contains("同じ名前は使えません"));
        assert!(error("yml", &[("sub/a.yml", SCREEN)]).contains("拡張子"));
        assert!(error("empty", &[("sub/_common.yaml", "elements: {}")]).contains("画面のYAML"));
    }
}
