//! 仕様書(YAML)の読み込みと検証、JavaScriptへの変換。

use indexmap::IndexMap;
use pulldown_cmark::{Event, Options, Parser, html};
use serde::{Deserialize, Serialize};

/// YAMLに書かれたままの項目。値が空の項目は `None` になる。
type RawEntry = IndexMap<String, Option<String>>;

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
}

impl Spec {
    /// YAMLを読み込んで検証する。問題があれば、見つかったものをすべて返す。
    pub fn parse(yaml: &str) -> Result<Self, Vec<String>> {
        let raw: RawSpec = serde_saphyr::from_str(yaml).map_err(|e| vec![e.to_string()])?;
        let mut errors = Vec::new();
        let screen = Entry::new("screen", raw.screen, &mut errors);
        if screen.name.as_deref().unwrap_or_default().trim().is_empty() {
            errors.push("screen: name(名称)がありません".to_string());
        }
        let elements = raw
            .elements
            .into_iter()
            .map(|(key, entry)| {
                let mut entry = Entry::new(&format!("elements.{key}"), entry, &mut errors);
                entry.name = None;
                (key, entry)
            })
            .collect();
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
    fn new(path: &str, mut raw: RawEntry, errors: &mut Vec<String>) -> Self {
        if raw.contains_key("extends") {
            errors.push(format!("{path}: extends にはまだ対応していません"));
        }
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
        Spec::parse(yaml).unwrap_err().join("\n")
    }

    #[test]
    fn 自由項目は書いた順と表記のまま残る() {
        let spec = Spec::parse(
            "screen: {name: 画面}\nelements:\n  a:\n    種別: ボタン\n    name: A\n    桁: 001\n    必須: true\n    版: 1.10\n    備考:\n",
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
        let js = |yaml| Spec::parse(yaml).unwrap().to_javascript();
        let omitted = js("screen: {name: 画面}\nelements:\n  a: {description: x}\n");
        let named = js("screen: {name: 画面}\nelements:\n  a: {name: 名称, description: x}\n");
        assert_eq!(omitted, named);
    }

    #[test]
    fn 誤りをすべて報告する() {
        let e = errors("screen: {}\nelements:\n  a: {extends: b}\n");
        assert!(
            e.contains("screen: name") && e.contains("elements.a: extends"),
            "{e}"
        );
    }

    #[test]
    fn 誤ったyamlはエラーになる() {
        errors("elements: {}");
        errors("screen: {name: x}\nelement: {}");
        errors("screen: {name: x}\nelements:\n  a: {name: 1}\n  a: {name: 2}");
        errors("screen: {name: x}\nelements:\n  a: {name: a, 種別: [x, y]}");
        errors("screen: {name: x}\nelements:\n  a: {name: a, extends: b}");
    }
}
