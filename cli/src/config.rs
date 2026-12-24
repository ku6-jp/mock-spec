//! プロジェクト用の設定ファイル。仕様書の項目に対する規則を定める。

use indexmap::IndexMap;
use serde::Deserialize;

/// YAMLに書かれたままの項目。値が空の項目は `None` になる。
pub type RawEntry = IndexMap<String, Option<String>>;

#[derive(Default, Deserialize)]
#[serde(default, deny_unknown_fields)]
pub struct Config {
    pub screen: Rules,
    pub elements: Rules,
}

/// 項目名ごとの規則。規則のない項目は自由に書ける。
#[derive(Default, Deserialize)]
#[serde(transparent)]
pub struct Rules(IndexMap<String, Rule>);

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Rule {
    /// 必ず書く
    #[serde(default)]
    required: bool,
    /// ほかの項目が、指定したいずれかの値の場合は必ず書く。複数の項目を指定した場合は、すべて満たすとき
    required_when: Option<IndexMap<String, Vec<String>>>,
    /// 書ける値
    values: Option<Vec<String>>,
}

impl Config {
    pub fn parse(yaml: &str) -> Result<Self, Vec<String>> {
        let config: Self = serde_saphyr::from_str(yaml).map_err(|e| vec![e.to_string()])?;
        let mut errors = config.screen.mistakes("screen");
        errors.extend(config.elements.mistakes("elements"));
        if errors.is_empty() {
            Ok(config)
        } else {
            Err(errors)
        }
    }
}

impl Rules {
    /// 規則に反している点をすべて返す。
    pub fn check(&self, entry: &RawEntry) -> Vec<String> {
        let mut errors = Vec::new();
        for (field, rule) in &self.0 {
            match value(entry, field) {
                Some(v) => {
                    if let Some(values) = &rule.values
                        && !values.iter().any(|allowed| allowed == v)
                    {
                        errors.push(format!(
                            "「{field}」に「{v}」は書けません(書ける値: {})",
                            values.join("、")
                        ));
                    }
                }
                None if rule.required => errors.push(format!("「{field}」がありません")),
                None => {
                    if let Some(reason) = rule.required_reason(entry) {
                        errors.push(format!("{reason}場合は「{field}」が必要です"));
                    }
                }
            }
        }
        errors
    }

    /// 決して満たされない条件など、設定の書き間違いを返す。
    fn mistakes(&self, section: &str) -> Vec<String> {
        let mut errors = Vec::new();
        for (field, rule) in &self.0 {
            let mut report = |message: String| errors.push(format!("{section}.{field}: {message}"));
            if field == "extends" {
                report("extends には規則を指定できません".to_string());
            }
            if rule.values.as_ref().is_some_and(Vec::is_empty) {
                report("values に値がありません".to_string());
            }
            let Some(conditions) = &rule.required_when else {
                continue;
            };
            if rule.required {
                report("required と required_when は同時に指定できません".to_string());
            }
            if conditions.is_empty() {
                report("required_when に条件がありません".to_string());
            }
            for (other, expected) in conditions {
                if other == field {
                    report("required_when に自分自身は指定できません".to_string());
                }
                if expected.is_empty() {
                    report(format!("required_when の「{other}」に値がありません"));
                }
                let Some(values) = self.0.get(other).and_then(|r| r.values.as_ref()) else {
                    continue;
                };
                for v in expected.iter().filter(|v| !values.contains(v)) {
                    report(format!(
                        "required_when の「{v}」は、「{other}」に書ける値にありません"
                    ));
                }
            }
        }
        errors
    }
}

impl Rule {
    /// 条件を満たしていれば、その内容を文にして返す。
    fn required_reason(&self, entry: &RawEntry) -> Option<String> {
        let matched: Option<Vec<_>> = self
            .required_when
            .as_ref()?
            .iter()
            .map(|(other, expected)| {
                let v = value(entry, other)?;
                expected
                    .iter()
                    .any(|e| e == v)
                    .then(|| format!("「{other}」が「{v}」"))
            })
            .collect();
        Some(format!("{}の", matched?.join("、")))
    }
}

/// 項目の値。空の項目は、書かれていないものとして扱う。
fn value<'a>(entry: &'a RawEntry, field: &str) -> Option<&'a str> {
    let v = entry.get(field)?.as_deref()?.trim();
    (!v.is_empty()).then_some(v)
}

#[cfg(test)]
mod tests {
    use super::*;

    const CONFIG: &str = "
elements:
  種別: {required: true, values: [入力, ボタン, 1.10]}
  桁数: {required_when: {種別: [入力]}}
  備考: {required_when: {種別: [入力, ボタン], 状態: [保留]}}
";

    fn check(entry: &str) -> Vec<String> {
        let entry: RawEntry = serde_saphyr::from_str(entry).unwrap();
        Config::parse(CONFIG).unwrap().elements.check(&entry)
    }

    #[test]
    fn 規則に合っていれば誤りはない() {
        for entry in [
            "{種別: 入力, 桁数: 10}",
            "{種別: ボタン, 自由: x}",
            "{種別: 1.10}",
            "{種別: ボタン, 状態: 保留, 備考: x}",
        ] {
            assert_eq!(check(entry), Vec::<String>::new(), "{entry}");
        }
    }

    #[test]
    fn 規則に反する点を報告する() {
        assert_eq!(check("{自由: x}"), ["「種別」がありません"]);
        assert_eq!(check("{種別: }"), ["「種別」がありません"]);
        assert_eq!(
            check("{種別: ぼたん}"),
            ["「種別」に「ぼたん」は書けません(書ける値: 入力、ボタン、1.10)"]
        );
        assert_eq!(
            check("{種別: 入力, 状態: 保留}"),
            [
                "「種別」が「入力」の場合は「桁数」が必要です",
                "「種別」が「入力」、「状態」が「保留」の場合は「備考」が必要です"
            ]
        );
    }

    #[test]
    fn 設定の書き間違いを報告する() {
        for yaml in [
            "elements: {a: {require: true}}",
            "element: {}",
            "elements: {a: {values: []}}",
            "elements: {a: {required_when: {}}}",
            "elements: {a: {required_when: {b: []}}}",
            "elements: {a: {required_when: {a: [x]}}}",
            "elements: {a: {required: true, required_when: {b: [x]}}}",
            "elements: {a: {required_when: {b: [z]}}, b: {values: [x, y]}}",
            "elements: {extends: {required: true}}",
        ] {
            assert!(Config::parse(yaml).is_err(), "{yaml}");
        }
    }
}
