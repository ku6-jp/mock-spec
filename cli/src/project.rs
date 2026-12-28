//! 仕様書のフォルダ全体の読み込み。

use std::{
    collections::HashMap,
    fs, io,
    path::{Component, Path, PathBuf},
    rc::Rc,
};

use anyhow::{Context, Result, bail};

use crate::{
    LIBRARY_NAME,
    config::Config,
    spec::{Common, Part, RawSpec, Spec},
};

/// 共通ファイルの名前
const COMMON_FILE: &str = "_common.yaml";
/// 設定ファイルの名前
const CONFIG_FILE: &str = "_config.yaml";
/// 部品ファイルの拡張子
const PART_SUFFIX: &str = ".inc.yaml";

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
        sources: Vec::new(),
        parts: HashMap::new(),
        broken: Vec::new(),
        screens: Vec::new(),
        errors: Vec::new(),
    };
    loader.folder(root, &Scope::default())?;
    // 部品ファイルはどのフォルダにもありうるため、すべて読み込んでから画面を変換する
    for (path, scope) in std::mem::take(&mut loader.sources) {
        loader.screen(&path, &scope)?;
    }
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

/// フォルダに適用する、設定と共通の仕様。上の階層のものに重ねた結果。
#[derive(Clone, Default)]
struct Scope {
    config: Config,
    common: Common,
}

/// 部品ファイルと画面のパスは、仕様書のフォルダから見たもの。
struct Loader<'a> {
    root: &'a Path,
    /// 変換する画面ファイル
    sources: Vec<(PathBuf, Rc<Scope>)>,
    parts: HashMap<PathBuf, Part>,
    /// 誤りがあって読み込めなかった部品ファイルと、読み込みを中止したフォルダ
    broken: Vec<PathBuf>,
    screens: Vec<Screen>,
    errors: Vec<String>,
}

impl Loader<'_> {
    /// 上の階層の設定と共通の仕様に、このフォルダのものを重ねてから、部品ファイルとサブフォルダを読み込む。
    fn folder(&mut self, dir: &Path, upper: &Scope) -> Result<()> {
        let (files, folders) = entries(dir).with_context(|| dir.display().to_string())?;
        if let Some(path) = files
            .iter()
            .find(|p| p.extension().is_some_and(|e| e == "yml"))
        {
            bail!("{}: 拡張子は .yaml にしてください", path.display());
        }
        let config_path = dir.join(CONFIG_FILE);
        let common_path = dir.join(COMMON_FILE);

        let Scope {
            mut config,
            mut common,
        } = upper.clone();
        if files.contains(&config_path)
            && let Err(e) = config.merge(&read(&config_path)?)
        {
            // 設定や共通の仕様に誤りがあると、画面の誤りを正しく判定できないため、先へ進まない
            self.report(&config_path, e);
            self.broken.push(self.relative(dir));
            return Ok(());
        }
        let mut own_keys = Vec::new();
        if files.contains(&common_path) {
            match common.merge(&read(&common_path)?) {
                Ok(keys) => own_keys = keys,
                Err(e) => {
                    self.report(&common_path, e);
                    self.broken.push(self.relative(dir));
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
            self.broken.push(self.relative(dir));
            return Ok(());
        }

        let scope = Rc::new(Scope { config, common });
        for path in &files {
            if *path == config_path || *path == common_path {
                continue;
            }
            let relative = self.relative(path);
            if !is_part(path) {
                self.sources.push((relative, Rc::clone(&scope)));
                continue;
            }
            match Part::parse(&read(path)?, &scope.common, &scope.config) {
                Ok(part) => {
                    self.parts.insert(relative, part);
                }
                Err(e) => {
                    self.report(path, e);
                    self.broken.push(relative);
                }
            }
        }
        for folder in &folders {
            self.folder(folder, &scope)?;
        }
        Ok(())
    }

    fn screen(&mut self, relative: &Path, scope: &Scope) -> Result<()> {
        let path = &self.root.join(relative);
        let out = relative.with_extension("js");
        if out == Path::new(LIBRARY_NAME) {
            self.report(path, ["表示用ライブラリと同じ名前は使えません".to_string()]);
            return Ok(());
        }
        match self.convert(&read(path)?, relative, scope) {
            Ok(Some(spec)) => {
                let depth = relative.components().count() - 1;
                self.screens.push(Screen {
                    path: out,
                    javascript: spec
                        .to_javascript(&format!("{}{LIBRARY_NAME}", "../".repeat(depth))),
                });
            }
            Ok(None) => {}
            Err(e) => self.report(path, e),
        }
        Ok(())
    }

    /// 画面ファイルを変換する。報告済みの誤りがある部品ファイルを使っている場合は、
    /// 画面の誤りを正しく判定できないため `None` を返す。
    fn convert(
        &self,
        yaml: &str,
        relative: &Path,
        scope: &Scope,
    ) -> Result<Option<Spec>, Vec<String>> {
        let raw = RawSpec::read(yaml)?;
        let include = raw.include.clone();
        let folder = relative.parent().unwrap_or(Path::new(""));
        let mut errors = Vec::new();
        let mut paths = Vec::new();
        let mut parts = Vec::new();
        let mut broken = false;
        for written in &include {
            let path = match part_path(folder, written) {
                Ok(path) if paths.contains(&path) => {
                    errors.push(format!("include: `{written}` を重複して指定しています"));
                    continue;
                }
                Ok(path) => path,
                Err(e) => {
                    errors.push(format!("include: `{written}` {e}"));
                    continue;
                }
            };
            if let Some(part) = self.parts.get(&path) {
                parts.push((written.as_str(), part));
            } else if self.broken.iter().any(|b| path.starts_with(b)) {
                broken = true;
            } else {
                errors.push(format!("include: `{written}` がありません"));
            }
            paths.push(path);
        }
        if !errors.is_empty() {
            return Err(errors);
        }
        if broken {
            return Ok(None);
        }
        Spec::new(raw, &parts, &scope.common, &scope.config).map(Some)
    }

    /// 仕様書のフォルダから見たパス
    fn relative(&self, path: &Path) -> PathBuf {
        path.strip_prefix(self.root)
            .expect("読み込むファイルは必ずフォルダ内にある")
            .to_path_buf()
    }

    fn report(&mut self, path: &Path, errors: impl IntoIterator<Item = String>) {
        self.errors.extend(
            errors
                .into_iter()
                .map(|e| format!("{}: {e}", path.display())),
        );
    }
}

fn is_part(path: &Path) -> bool {
    path.file_name()
        .is_some_and(|name| name.to_string_lossy().ends_with(PART_SUFFIX))
}

/// `include` に書かれたパスを、仕様書のフォルダから見たパスにする。`folder` は画面ファイルのフォルダ。
fn part_path(folder: &Path, written: &str) -> Result<PathBuf, String> {
    let mut path = folder.to_path_buf();
    for component in Path::new(written).components() {
        match component {
            Component::Normal(name) => path.push(name),
            Component::CurDir => {}
            Component::ParentDir => {
                if !path.pop() {
                    return Err("は仕様書のフォルダの外にあるため、指定できません".to_string());
                }
            }
            Component::RootDir | Component::Prefix(_) => {
                return Err(
                    "は絶対パスです。画面ファイルから見た相対パスで書いてください".to_string(),
                );
            }
        }
    }
    if !is_part(&path) {
        return Err(format!("の拡張子が {PART_SUFFIX} ではありません"));
    }
    let hidden = |c: Component| c.as_os_str().to_string_lossy().starts_with('.');
    if path.parent().is_some_and(|p| p.components().any(hidden)) {
        return Err("は `.` で始まるフォルダの中にあるため、指定できません".to_string());
    }
    Ok(path)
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

    #[test]
    fn 部品ファイルは置いたフォルダの共通の仕様を引き継ぐ() {
        let screens = load_files(
            "include",
            &[
                (
                    "_common.yaml",
                    "elements: {logo: {説明: 最上位, 条件: 最上位の条件}}",
                ),
                (
                    "a/show.yaml",
                    "include: [../z/_order.inc.yaml]\nscreen: {name: x}",
                ),
                ("a/_common.yaml", "elements: {logo: {条件: 画面側の条件}}"),
                (
                    "z/_common.yaml",
                    "elements: {logo: {条件: 部品側の条件}, other: {説明: 持ち込まない}}",
                ),
                (
                    "z/_order.inc.yaml",
                    "elements: {logo: {extends: logo}, number: {説明: 注文番号}}",
                ),
            ],
        )
        .unwrap();
        // 部品ファイルは画面として出力しない
        assert_eq!(screens.len(), 1);
        let js = &screens[0].javascript;
        for text in ["最上位", "部品側の条件", "注文番号"] {
            assert!(js.contains(text), "{text}: {js}");
        }
        for text in ["画面側の条件", "持ち込まない"] {
            assert!(!js.contains(text), "{text}: {js}");
        }
    }

    #[test]
    fn includeのパスの誤りを報告する() {
        let screen = "screen: {name: x}\ninclude:
  - ../p.inc.yaml
  - .././sub/../p.inc.yaml
  - ../../p.inc.yaml
  - /p.inc.yaml
  - ../.hidden/p.inc.yaml
  - ../a.yaml
  - none.inc.yaml
";
        let e = error(
            "include-path",
            &[
                ("p.inc.yaml", "elements: {}"),
                (".hidden/p.inc.yaml", "elements: {}"),
                ("a.yaml", SCREEN),
                ("sub/b.yaml", screen),
            ],
        );
        assert_eq!(e.lines().count(), 7, "{e}");
        for expected in [
            "重複して",
            "フォルダの外",
            "絶対パス",
            "`.` で始まる",
            "拡張子が",
            "`none.inc.yaml` がありません",
        ] {
            assert!(e.contains(expected), "{expected}: {e}");
        }
    }

    #[test]
    fn 部品ファイルの誤りは部品ファイルにだけ示す() {
        let e = error(
            "include-blame",
            &[
                (
                    "a.yaml",
                    "include: [p.inc.yaml, sub/deep/q.inc.yaml]\nscreen: {name: x}\nelements: {b: {extends: c}}",
                ),
                // どの画面からも読み込まれていなくても検証する
                ("unused.inc.yaml", "elements: {a: {extends: x}}"),
                ("p.inc.yaml", "elements: {a: {extends: x}}"),
                ("sub/_common.yaml", "誤り: x"),
                ("sub/deep/q.inc.yaml", "elements: {}"),
            ],
        );
        for expected in ["unused.inc.yaml: ", "/p.inc.yaml: ", "sub/_common.yaml: "] {
            assert!(e.contains(expected), "{e}");
        }
        assert!(!e.contains("a.yaml: ") && !e.contains("q.inc.yaml"), "{e}");
    }

    #[test]
    fn 部品ファイルは画面側の規則も満たす必要がある() {
        let part = ("p.inc.yaml", "elements: {a: {種別: 甲}}");
        let config = ("sub/_config.yaml", "elements: {備考: {required: true}}");
        let e = error(
            "include-config",
            &[
                part,
                config,
                ("sub/b.yaml", "include: [../p.inc.yaml]\nscreen: {name: x}"),
            ],
        );
        assert!(
            e.contains("sub/b.yaml: elements.a(`../p.inc.yaml` から読み込み): 「備考」"),
            "{e}"
        );
        // 画面ファイルで補えばよい
        let fixed =
            "include: [../p.inc.yaml]\nscreen: {name: x}\nelements: {a: {extends: a, 備考: y}}";
        assert!(load_files("include-fixed", &[part, config, ("sub/b.yaml", fixed)]).is_ok());
    }
}
