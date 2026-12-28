//! 仕様書(YAML)の読み込みと検証、JavaScriptへの変換。

use std::collections::HashSet;

use indexmap::IndexMap;
use pulldown_cmark::{Event, Options, Parser, html};
use serde::{Deserialize, Serialize};

use crate::config::{Config, DESCRIPTION, Place, RawEntry};

/// 画面ファイルに書かれたままの内容。
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub struct RawSpec {
    /// 読み込む部品ファイル。画面ファイルから見た相対パス
    #[serde(default)]
    pub include: Vec<String>,
    screen: RawEntry,
    #[serde(default)]
    elements: IndexMap<String, RawEntry>,
}

impl RawSpec {
    pub fn read(yaml: &str) -> Result<Self, Vec<String>> {
        serde_saphyr::from_str(yaml).map_err(|e| vec![e.to_string()])
    }
}

/// ブラウザに渡す仕様データ。web/src/spec.ts の型と対応する。
#[derive(Debug, Serialize)]
pub struct Spec {
    screen: Entry,
    layout: Layout,
    elements: IndexMap<String, Entry>,
}

/// 項目を表示する順。隠す項目は含まない。説明は `description` で表す。
#[derive(Debug, Serialize)]
struct Layout {
    /// 画面全体の情報(一覧パネルの上部に表示する)
    screen: Vec<String>,
    /// 一覧パネルの表
    list: Vec<String>,
    /// 仕様パネル
    popup: Vec<String>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct Entry {
    /// 画面の名称。要素の名称はYAML上の目印で、画面には表示しないため `None` にする。
    #[serde(skip_serializing_if = "Option::is_none")]
    name: Option<String>,
    description_html: String,
    fields: Vec<(String, String)>,
    /// 共通ファイルか部品ファイルだけに書かれた要素か。その画面で使っていなければ、一覧に載せない。
    #[serde(skip_serializing_if = "std::ops::Not::not")]
    common: bool,
}

/// 共通ファイルの仕様。画面の仕様に取り込んで使う。
#[derive(Clone, Default)]
pub struct Common {
    elements: IndexMap<String, RawEntry>,
}

/// 共通ファイルと部品ファイルに書かれたままの内容。
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct RawElements {
    #[serde(default)]
    elements: IndexMap<String, RawEntry>,
}

impl Common {
    /// 共通ファイルを読み込み、これまでの仕様(上の階層のもの)に項目単位で重ねる。
    /// 読み込んだファイルに書かれていたキーを返す。
    pub fn merge(&mut self, yaml: &str) -> Result<Vec<String>, Vec<String>> {
        let RawElements { elements } =
            serde_saphyr::from_str(yaml).map_err(|e| vec![e.to_string()])?;
        let errors: Vec<_> = elements
            .iter()
            .filter(|(_, entry)| entry.contains_key("extends"))
            .map(|(key, _)| format!("elements.{key}: 共通ファイルでは extends を使えません"))
            .collect();
        if !errors.is_empty() {
            return Err(errors);
        }
        let keys = elements.keys().cloned().collect();
        for (key, entry) in elements {
            self.elements.entry(key).or_default().extend(entry);
        }
        Ok(keys)
    }

    /// 規則に反している要素のキーと、その内容を返す。
    /// 共通の仕様はそのまま表示されることもあるため、単独で規則を満たしている必要がある。
    pub fn check(&self, config: &Config) -> Vec<(String, String)> {
        self.elements
            .iter()
            .flat_map(|(key, entry)| {
                let errors = config.elements.check(entry);
                errors.into_iter().map(|e| (key.clone(), e))
            })
            .collect()
    }
}

/// 部品ファイルの仕様。`include` した画面の仕様に取り込んで使う。
pub struct Part {
    elements: IndexMap<String, PartElement>,
}

struct PartElement {
    /// 共通ファイルの仕様を引き継いだ結果
    entry: RawEntry,
    /// 共通ファイルの同じキーを引き継いでいるか。画面側の共通ファイルに同じキーがあっても、こちらを優先する
    extends_same_key: bool,
}

impl Part {
    /// 部品ファイルを読み込む。`common` と `config` は、部品ファイルを置いたフォルダのもの。
    pub fn parse(yaml: &str, common: &Common, config: &Config) -> Result<Self, Vec<String>> {
        let RawElements { elements: raw } =
            serde_saphyr::from_str(yaml).map_err(|e| vec![e.to_string()])?;
        let mut errors = Vec::new();
        let mut elements = IndexMap::new();
        for (key, entry) in raw {
            let extends_same_key = entry.get("extends").and_then(Option::as_ref) == Some(&key);
            match resolve(&key, entry, &Inherited::new(common)) {
                Ok(entry) => {
                    for e in config.elements.check(&entry) {
                        errors.push(format!("elements.{key}: {e}"));
                    }
                    let element = PartElement {
                        entry,
                        extends_same_key,
                    };
                    elements.insert(key, element);
                }
                Err(e) => errors.push(format!("elements.{key}: {e}")),
            }
        }
        if errors.is_empty() {
            Ok(Self { elements })
        } else {
            Err(errors)
        }
    }
}

/// `extends` で引き継げる仕様。一覧に載せる順(部品ファイル、共通ファイル)に並べる。
struct Inherited<'a>(IndexMap<&'a str, Base<'a>>);

struct Base<'a> {
    entry: &'a RawEntry,
    /// 部品ファイルの仕様の場合は、`include` に書かれたパス
    part: Option<&'a str>,
}

impl<'a> Inherited<'a> {
    fn new(common: &'a Common) -> Self {
        let mut inherited = Self(IndexMap::new());
        inherited.add_common(common);
        inherited
    }

    /// 部品ファイルと共通ファイルの仕様を合わせる。重複して、どちらを使うか決められないキーも返す。
    fn with_parts(parts: &[(&'a str, &'a Part)], common: &'a Common) -> (Self, Vec<String>) {
        let mut inherited = Self(IndexMap::new());
        let mut errors = Vec::new();
        for &(path, part) in parts {
            for (key, element) in &part.elements {
                if let Some(other) = inherited.0.get(key.as_str()).and_then(|b| b.part) {
                    errors.push(format!(
                        "include: `{other}` と `{path}` に同じキー `{key}` があります"
                    ));
                    continue;
                }
                if common.elements.contains_key(key) && !element.extends_same_key {
                    errors.push(format!(
                        "include: `{path}` のキー `{key}` が、この画面の共通ファイルにもあります"
                    ));
                }
                let base = Base {
                    entry: &element.entry,
                    part: Some(path),
                };
                inherited.0.insert(key, base);
            }
        }
        inherited.add_common(common);
        (inherited, errors)
    }

    fn add_common(&mut self, common: &'a Common) {
        for (key, entry) in &common.elements {
            self.0.entry(key).or_insert(Base { entry, part: None });
        }
    }
}

/// 要素に `extends` があれば、引き継ぐ仕様に差分を重ねる。
fn resolve(key: &str, mut entry: RawEntry, inherited: &Inherited) -> Result<RawEntry, String> {
    let Some(base) = entry.shift_remove("extends") else {
        let Some(same) = inherited.0.get(key) else {
            return Ok(entry);
        };
        let place = match same.part {
            Some(path) => format!("部品ファイル `{path}` "),
            None => "共通ファイル".to_string(),
        };
        return Err(format!(
            "{place}に同じキーがあります。その仕様を引き継ぐ場合は `extends: {key}` を書いてください"
        ));
    };
    let base = base.unwrap_or_default();
    let Some(found) = inherited.0.get(base.as_str()) else {
        let place = if inherited.0.values().any(|b| b.part.is_some()) {
            "共通ファイルにも、include した部品ファイルにも"
        } else {
            "共通ファイルに"
        };
        return Err(format!("extends に書かれた `{base}` が{place}ありません"));
    };
    // 引き継いだ項目の並びを保ったまま値を差し替え、新しい項目は後ろに加える
    let mut merged = found.entry.clone();
    merged.extend(entry);
    Ok(merged)
}

impl Spec {
    /// 部品ファイルと共通ファイルの仕様を取り込んで検証する。問題があれば、見つかったものをすべて返す。
    /// `parts` は、`include` に書かれた順の、パスと内容。
    pub fn new(
        raw: RawSpec,
        parts: &[(&str, &Part)],
        common: &Common,
        config: &Config,
    ) -> Result<Self, Vec<String>> {
        let (inherited, mut errors) = Inherited::with_parts(parts, common);

        if raw.screen.contains_key("extends") {
            errors.push("screen: extends は要素にだけ使えます".to_string());
        }
        for e in config.screen.check(&raw.screen) {
            errors.push(format!("screen: {e}"));
        }
        let mut screen = Entry::new(raw.screen);
        if screen.name.as_deref().unwrap_or_default().trim().is_empty() {
            errors.push("screen: name(名称)がありません".to_string());
        }

        let mut elements = IndexMap::new();
        let own_keys: HashSet<_> = raw.elements.keys().cloned().collect();
        for (key, entry) in raw.elements {
            match resolve(&key, entry, &inherited) {
                Ok(entry) => {
                    for e in config.elements.check(&entry) {
                        errors.push(format!("elements.{key}: {e}"));
                    }
                    elements.insert(key, Entry::element(entry, false));
                }
                Err(e) => errors.push(format!("elements.{key}: {e}")),
            }
        }
        for (key, base) in &inherited.0 {
            if own_keys.contains(*key) {
                continue;
            }
            // 共通ファイルの仕様は検証済み。部品ファイルは、別のフォルダの規則で検証されていることがある
            if let Some(path) = base.part {
                for e in config.elements.check(base.entry) {
                    errors.push(format!("elements.{key}(`{path}` から読み込み): {e}"));
                }
            }
            elements.insert(key.to_string(), Entry::element(base.entry.clone(), true));
        }

        let layout = Layout::new(&screen, &elements, config);
        // どこにも表示しない項目は、閲覧者に渡すファイルに含めない
        screen.retain(&layout.screen);
        let shown = [layout.list.as_slice(), &layout.popup].concat();
        for entry in elements.values_mut() {
            entry.retain(&shown);
        }

        if errors.is_empty() {
            Ok(Self {
                screen,
                layout,
                elements,
            })
        } else {
            Err(errors)
        }
    }

    /// モックの `<script>` から読み込むJavaScriptを作る。
    /// `library` は、このJavaScriptから見た表示用ライブラリの相対パス。
    pub fn to_javascript(&self, library: &str) -> String {
        let json = serde_json::to_string_pretty(self).expect("仕様データは必ずJSONにできる");
        // 先頭のBOMは、UTF-8以外で書かれたモックから読み込まれても文字化けしないようにするため
        format!(
            "\u{feff}// mock-spec が生成したファイルです。編集せず、元のYAMLを変更してください。
window.__MOCK_SPEC__ = {json};
(() => {{
  const script = document.createElement(\"script\");
  script.src = new URL(\"{library}\", document.currentScript.src).href;
  document.head.append(script);
}})();
"
        )
    }
}

impl Layout {
    /// 並び順を画面内で揃えるため、すべての要素の項目をまとめて並べる。
    fn new(screen: &Entry, elements: &IndexMap<String, Entry>, config: &Config) -> Self {
        let arrange = |place| {
            let labels = elements.values().flat_map(Entry::labels);
            config.elements.arrange(place, labels)
        };
        Self {
            screen: config.screen.arrange(Place::List, screen.labels()),
            list: arrange(Place::List),
            popup: arrange(Place::Popup),
        }
    }
}

impl Entry {
    fn labels(&self) -> impl Iterator<Item = &str> {
        let fields = self.fields.iter().map(|(label, _)| label.as_str());
        std::iter::once(DESCRIPTION).chain(fields)
    }

    /// 指定した項目だけを残す。
    fn retain(&mut self, labels: &[String]) {
        let shown = |label: &str| labels.iter().any(|l| l == label);
        self.fields.retain(|(label, _)| shown(label));
        if !shown(DESCRIPTION) {
            self.description_html.clear();
        }
    }

    fn new(mut raw: RawEntry) -> Self {
        let name = raw.shift_remove("name").flatten();
        let description = raw
            .shift_remove("description")
            .flatten()
            .unwrap_or_default();
        Self {
            name,
            description_html: markdown_to_html(&description),
            fields: raw
                .into_iter()
                .map(|(k, v)| (k, v.unwrap_or_default()))
                .collect(),
            common: false,
        }
    }

    fn element(raw: RawEntry, common: bool) -> Self {
        Self {
            name: None,
            common,
            ..Self::new(raw)
        }
    }
}

/// 改行はそのまま改行として扱い、HTMLタグは文字として表示する。
fn markdown_to_html(markdown: &str) -> String {
    let options = Options::ENABLE_TABLES | Options::ENABLE_STRIKETHROUGH;
    let events = Parser::new_ext(markdown, options).map(|event| match event {
        Event::SoftBreak => Event::HardBreak,
        Event::Html(text) | Event::InlineHtml(text) => Event::Text(text),
        event => event,
    });
    let mut out = String::new();
    html::push_html(&mut out, events);
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    fn parse(yaml: &str, common: &Common, config: &Config) -> Result<Spec, Vec<String>> {
        Spec::new(RawSpec::read(yaml)?, &[], common, config)
    }

    fn errors(yaml: &str) -> String {
        parse(yaml, &Common::default(), &Config::default())
            .unwrap_err()
            .join("\n")
    }

    #[test]
    fn 自由項目は書いた順と表記のまま残る() {
        let spec = parse(
            "screen: {name: 画面}\nelements:\n  a:\n    種別: ボタン\n    name: A\n    桁: 001\n    必須: true\n    版: 1.10\n    備考:\n",
            &Common::default(), &Config::default(),
        )
        .unwrap();
        let fields: Vec<_> = spec.elements["a"]
            .fields
            .iter()
            .map(|(k, v)| (k.as_str(), v.as_str()))
            .collect();
        assert_eq!(
            fields,
            [
                ("種別", "ボタン"),
                ("桁", "001"),
                ("必須", "true"),
                ("版", "1.10"),
                ("備考", "")
            ]
        );
    }

    #[test]
    fn 説明はmarkdownとして変換しタグは文字にする() {
        assert_eq!(
            markdown_to_html("一行目\n二行目"),
            "<p>一行目<br />\n二行目</p>\n"
        );
        assert_eq!(markdown_to_html("- a"), "<ul>\n<li>a</li>\n</ul>\n");
        assert_eq!(markdown_to_html("<b>x"), "<p>&lt;b&gt;x</p>\n");
    }

    #[test]
    fn 名称は画面では必須で要素では省略できる() {
        assert!(errors("screen: {}").contains("screen: name"));
        let js = |yaml| {
            parse(yaml, &Common::default(), &Config::default())
                .unwrap()
                .to_javascript("mock-spec.js")
        };
        let omitted = js("screen: {name: 画面}\nelements:\n  a: {description: x}\n");
        let named = js("screen: {name: 画面}\nelements:\n  a: {name: 名称, description: x}\n");
        assert_eq!(omitted, named);
    }

    fn read_common(yaml: &str) -> Result<Common, Vec<String>> {
        let mut common = Common::default();
        common.merge(yaml).map(|_| common)
    }

    fn common() -> Common {
        read_common("elements:\n  logo: {name: ロゴ, description: 共通, 種別: 画像, 条件: 常に}\n  menu: {種別: 一覧}\n").unwrap()
    }

    fn fields(entry: &Entry) -> Vec<(&str, &str)> {
        entry
            .fields
            .iter()
            .map(|(k, v)| (k.as_str(), v.as_str()))
            .collect()
    }

    #[test]
    fn extendsは共通の仕様に差分を重ねる() {
        let spec = parse(
            "screen: {name: 画面}\nelements:\n  logo: {extends: logo, 備考: 差分, 条件: 時々}\n  sub: {extends: logo, description: 別}\n",
            &common(),
            &Config::default(),
        )
        .unwrap();
        let logo = &spec.elements["logo"];
        assert_eq!(
            fields(logo),
            [("種別", "画像"), ("条件", "時々"), ("備考", "差分")]
        );
        assert_eq!(logo.description_html, "<p>共通</p>\n");
        assert!(!logo.common);
        assert_eq!(spec.elements["sub"].description_html, "<p>別</p>\n");
        assert_eq!(
            fields(&spec.elements["sub"]),
            [("種別", "画像"), ("条件", "常に")]
        );
        // 画面ファイルにない共通の仕様も、印を付けて取り込む
        assert!(spec.elements["menu"].common);
        assert_eq!(spec.elements.len(), 3);
    }

    #[test]
    fn 共通ファイルに関する誤りを報告する() {
        let error = |yaml: &str| {
            parse(yaml, &common(), &Config::default())
                .unwrap_err()
                .join("\n")
        };
        let e = error(
            "screen: {}\nelements:\n  logo: {種別: x}\n  a: {extends: b}\n  b: {種別: y}\n  c: {extends: }\n",
        );
        assert_eq!(e.lines().count(), 4, "{e}");
        assert!(
            e.contains("screen: name") && e.contains("elements.logo: 共通ファイルに同じキー"),
            "{e}"
        );
        assert!(e.contains("elements.a: extends に書かれた `b`"), "{e}");
        assert!(error("screen: {name: x, extends: logo}").contains("screen: extends"));
        assert!(read_common("elements:\n  a: {extends: b}\n  b: {}").is_err());
        assert!(read_common("screen: {name: x}\nelements: {}").is_err());
    }

    #[test]
    fn 誤ったyamlはエラーになる() {
        errors("elements: {}");
        errors("screen: {name: x}\nelement: {}");
        errors("screen: {name: x}\nelements:\n  a: {name: 1}\n  a: {name: 2}");
        errors("screen: {name: x}\nelements:\n  a: {name: a, 種別: [x, y]}");
        errors("screen: {name: x}\nelements:\n  a: {name: a, extends: b}");
    }

    #[test]
    fn 表示する順を画面で揃え隠す項目は出力しない() {
        let mut config = Config::default();
        config
            .merge("screen: {b: {order_in_list: 1}, description: {order_in_list: 2}, 秘密: {hide_in_list: true}}\nelements: {種別: {order_in_list: 1}, description: {order_in_popup: 1}, あ: {order_in_popup: 0}, 秘密: {hide_in_list: true, hide_in_popup: true}, 備考: {hide_in_list: true}}")
            .unwrap();
        let spec = parse(
            "screen: {name: x, a: 1, b: 2, 秘密: 画面の秘密}\nelements:\n  p: {備考: 1, 秘密: 要素の秘密}\n  q: {あ: 1, 種別: 2}\n",
            &Common::default(),
            &config,
        )
        .unwrap();
        assert_eq!(spec.layout.screen, ["b", "description", "a"]);
        assert_eq!(spec.layout.list, ["description", "種別", "あ"]);
        assert_eq!(spec.layout.popup, ["あ", "description", "備考", "種別"]);
        assert!(!spec.to_javascript("mock-spec.js").contains("秘密"));
    }

    #[test]
    fn 規則は共通の仕様を引き継いだ結果に適用する() {
        let mut config = Config::default();
        config.merge(
            "screen: {担当: {required: true}}\nelements: {種別: {required: true, values: [画像]}}",
        )
        .unwrap();
        let common = read_common("elements: {logo: {種別: 画像}}").unwrap();
        assert!(common.check(&config).is_empty());
        let parse = |yaml| parse(yaml, &common, &config);
        assert!(parse("screen: {name: x, 担当: y}\nelements: {logo: {extends: logo}}").is_ok());
        let e = parse("screen: {name: x}\nelements: {logo: {extends: logo, 種別: 絵}, a: {}}")
            .unwrap_err();
        assert_eq!(e.len(), 3, "{e:?}");
        assert!(
            !read_common("elements: {logo: {}}")
                .unwrap()
                .check(&config)
                .is_empty()
        );
    }

    fn read_part(yaml: &str) -> Part {
        Part::parse(yaml, &common(), &Config::default()).unwrap()
    }

    #[test]
    fn 部品ファイルの仕様を取り込み差分を重ねる() {
        let one = read_part(
            "elements:\n  z: {種別: 甲, 条件: 常に}\n  logo: {extends: logo, 条件: 部品}\n",
        );
        let two = read_part("elements:\n  b: {extends: menu, 備考: x}\n");
        let raw = RawSpec::read(
            "screen: {name: 画面}\nelements:\n  own: {種別: y}\n  z: {extends: z, 条件: 時々}\n  sub: {extends: logo}\n",
        )
        .unwrap();
        let parts = [("one", &one), ("two", &two)];
        let spec = Spec::new(raw, &parts, &common(), &Config::default()).unwrap();
        // 画面、部品(includeの順)、共通の順に並ぶ
        let keys: Vec<_> = spec.elements.keys().map(String::as_str).collect();
        assert_eq!(keys, ["own", "z", "sub", "logo", "b", "menu"]);
        let common: Vec<_> = spec.elements.values().map(|e| e.common).collect();
        assert_eq!(common, [false, false, false, true, true, true]);
        assert_eq!(
            fields(&spec.elements["z"]),
            [("種別", "甲"), ("条件", "時々")]
        );
        // 部品が同じキーを引き継いでいれば、共通ファイルより優先する
        for key in ["logo", "sub"] {
            let expected = [("種別", "画像"), ("条件", "部品")];
            assert_eq!(fields(&spec.elements[key]), expected);
        }
        assert_eq!(
            fields(&spec.elements["b"]),
            [("種別", "一覧"), ("備考", "x")]
        );
    }

    #[test]
    fn 部品ファイルとのキーの重複を報告する() {
        let one = read_part("elements: {a: {}, b: {}}");
        let two = read_part("elements: {b: {}, c: {extends: logo}}");
        let error = |yaml: &str, common: &str| {
            let parts = [("one", &one), ("two", &two)];
            let common = read_common(common).unwrap();
            Spec::new(
                RawSpec::read(yaml).unwrap(),
                &parts,
                &common,
                &Config::default(),
            )
            .err()
            .unwrap()
        };
        // 別のキーを引き継いでいる場合は、優先しない
        let e = error(
            "screen: {name: x}\nelements: {a: {}, d: {extends: e}}",
            "elements: {c: {}}",
        );
        assert_eq!(e.len(), 4, "{e:?}");
        let e = e.join("\n");
        assert!(e.contains("`one` と `two` に同じキー `b`"), "{e}");
        assert!(e.contains("`two` のキー `c` が、この画面の共通"), "{e}");
        assert!(
            e.contains("elements.a: 部品ファイル `one` に同じキー"),
            "{e}"
        );
        assert!(e.contains("elements.d: extends に書かれた `e`"), "{e}");
    }

    #[test]
    fn 部品ファイルの誤りを報告する() {
        let mut config = Config::default();
        config.merge("elements: {種別: {required: true}}").unwrap();
        let errors = |yaml| Part::parse(yaml, &common(), &config).err().unwrap();
        let e =
            errors("elements:\n  logo: {種別: x}\n  a: {種別: x}\n  b: {extends: a}\n  c: {}\n");
        assert_eq!(e.len(), 3, "{e:?}");
        errors("screen: {name: x}\nelements: {}");
        errors("include: [a.inc.yaml]\nelements: {}");
        assert!(read_common("include: [a.inc.yaml]\nelements: {}").is_err());
    }
}
