//! 仕様書(YAML)の読み込みと検証、JavaScriptへの変換。

use indexmap::IndexMap;
use pulldown_cmark::{Event, Options, Parser, html};
use serde::{Deserialize, Serialize};

use crate::config::{Config, RawEntry};

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct RawSpec {
    screen: RawEntry,
    #[serde(default)]
    elements: IndexMap<String, RawEntry>,
}

/// ブラウザに渡す仕様データ。web/src/spec.ts の型と対応する。
#[derive(Debug, Serialize)]
pub struct Spec {
    screen: Entry,
    elements: IndexMap<String, Entry>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct Entry {
    /// 画面の名称。要素の名称はYAML上の目印で、画面には表示しないため `None` にする。
    #[serde(skip_serializing_if = "Option::is_none")]
    name: Option<String>,
    description_html: String,
    fields: Vec<(String, String)>,
    /// 共通ファイルだけに書かれた要素か。その画面で使っていなければ、一覧に載せない。
    #[serde(skip_serializing_if = "std::ops::Not::not")]
    common: bool,
}

/// 複数の画面で使う要素の仕様。画面の仕様に取り込んで使う。
#[derive(Default)]
pub struct Common {
    elements: IndexMap<String, RawEntry>,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct RawCommon {
    #[serde(default)]
    elements: IndexMap<String, RawEntry>,
}

impl Common {
    /// 共通の仕様はそのまま表示されることもあるため、単独で規則を満たしている必要がある。
    pub fn parse(yaml: &str, config: &Config) -> Result<Self, Vec<String>> {
        let RawCommon { elements } =
            serde_saphyr::from_str(yaml).map_err(|e| vec![e.to_string()])?;
        let mut errors = Vec::new();
        for (key, entry) in &elements {
            if entry.contains_key("extends") {
                errors.push(format!(
                    "elements.{key}: 共通ファイルでは extends を使えません"
                ));
            }
            for e in config.elements.check(entry) {
                errors.push(format!("elements.{key}: {e}"));
            }
        }
        if errors.is_empty() {
            Ok(Self { elements })
        } else {
            Err(errors)
        }
    }

    /// 画面ファイルの要素に `extends` があれば、共通ファイルの仕様に差分を重ねる。
    fn resolve(&self, key: &str, mut entry: RawEntry) -> Result<RawEntry, String> {
        let Some(base) = entry.shift_remove("extends") else {
            if self.elements.contains_key(key) {
                return Err(format!(
                    "共通ファイルに同じキーがあります。共通の仕様を引き継ぐ場合は `extends: {key}` を書いてください"
                ));
            }
            return Ok(entry);
        };
        let base = base.unwrap_or_default();
        let Some(common) = self.elements.get(&base) else {
            return Err(format!(
                "extends に書かれた `{base}` が共通ファイルにありません"
            ));
        };
        // 共通の項目の並びを保ったまま値を差し替え、新しい項目は後ろに加える
        let mut merged = common.clone();
        merged.extend(entry);
        Ok(merged)
    }
}

impl Spec {
    /// YAMLを読み込み、共通の仕様を取り込んで検証する。問題があれば、見つかったものをすべて返す。
    pub fn parse(yaml: &str, common: &Common, config: &Config) -> Result<Self, Vec<String>> {
        let raw: RawSpec = serde_saphyr::from_str(yaml).map_err(|e| vec![e.to_string()])?;
        let mut errors = Vec::new();

        if raw.screen.contains_key("extends") {
            errors.push("screen: extends は要素にだけ使えます".to_string());
        }
        for e in config.screen.check(&raw.screen) {
            errors.push(format!("screen: {e}"));
        }
        let screen = Entry::new(raw.screen);
        if screen.name.as_deref().unwrap_or_default().trim().is_empty() {
            errors.push("screen: name(名称)がありません".to_string());
        }

        let mut elements = IndexMap::new();
        for (key, entry) in raw.elements {
            match common.resolve(&key, entry) {
                Ok(entry) => {
                    for e in config.elements.check(&entry) {
                        errors.push(format!("elements.{key}: {e}"));
                    }
                    elements.insert(key, Entry::element(entry, false));
                }
                Err(e) => errors.push(format!("elements.{key}: {e}")),
            }
        }
        for (key, entry) in &common.elements {
            if !elements.contains_key(key) {
                elements.insert(key.clone(), Entry::element(entry.clone(), true));
            }
        }

        if errors.is_empty() {
            Ok(Self { screen, elements })
        } else {
            Err(errors)
        }
    }

    /// モックの `<script>` から読み込むJavaScriptを作る。
    pub fn to_javascript(&self) -> String {
        let json = serde_json::to_string_pretty(self).expect("仕様データは必ずJSONにできる");
        // 先頭のBOMは、UTF-8以外で書かれたモックから読み込まれても文字化けしないようにするため
        format!(
            "\u{feff}// mock-spec が生成したファイルです。編集せず、元のYAMLを変更してください。
window.__MOCK_SPEC__ = {json};
(() => {{
  const script = document.createElement(\"script\");
  script.src = new URL(\"mock-spec.js\", document.currentScript.src).href;
  document.head.append(script);
}})();
"
        )
    }
}

impl Entry {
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

    fn errors(yaml: &str) -> String {
        Spec::parse(yaml, &Common::default(), &Config::default())
            .unwrap_err()
            .join("\n")
    }

    #[test]
    fn 自由項目は書いた順と表記のまま残る() {
        let spec = Spec::parse(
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
            Spec::parse(yaml, &Common::default(), &Config::default())
                .unwrap()
                .to_javascript()
        };
        let omitted = js("screen: {name: 画面}\nelements:\n  a: {description: x}\n");
        let named = js("screen: {name: 画面}\nelements:\n  a: {name: 名称, description: x}\n");
        assert_eq!(omitted, named);
    }

    fn common() -> Common {
        Common::parse("elements:\n  logo: {name: ロゴ, description: 共通, 種別: 画像, 条件: 常に}\n  menu: {種別: 一覧}\n", &Config::default()).unwrap()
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
        let spec = Spec::parse(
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
            Spec::parse(yaml, &common(), &Config::default())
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
        assert!(
            Common::parse("elements:\n  a: {extends: b}\n  b: {}", &Config::default()).is_err()
        );
        assert!(Common::parse("screen: {name: x}\nelements: {}", &Config::default()).is_err());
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
    fn 規則は共通の仕様を引き継いだ結果に適用する() {
        let config = Config::parse(
            "screen: {担当: {required: true}}\nelements: {種別: {required: true, values: [画像]}}",
        )
        .unwrap();
        let common = Common::parse("elements: {logo: {種別: 画像}}", &config).unwrap();
        let parse = |yaml| Spec::parse(yaml, &common, &config);
        assert!(parse("screen: {name: x, 担当: y}\nelements: {logo: {extends: logo}}").is_ok());
        let e = parse("screen: {name: x}\nelements: {logo: {extends: logo, 種別: 絵}, a: {}}")
            .unwrap_err();
        assert_eq!(e.len(), 3, "{e:?}");
        assert!(Common::parse("elements: {logo: {}}", &config).is_err());
    }
}
