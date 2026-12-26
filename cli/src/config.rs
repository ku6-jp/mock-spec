//! プロジェクト用の設定ファイル。仕様書の項目に対する規則を定める。

use indexmap::IndexMap;
use serde::Deserialize;

/// YAMLに書かれたままの項目。値が空の項目は `None` になる。
pub type RawEntry = IndexMap<String, Option<String>>;

#[derive(Clone, Default, Deserialize)]
#[serde(default, deny_unknown_fields)]
pub struct Config {
    pub screen: Rules,
    pub elements: Rules,
}

/// 項目名ごとの規則。規則のない項目は自由に書ける。
#[derive(Clone, Default, Deserialize)]
#[serde(transparent)]
pub struct Rules(IndexMap<String, Rule>);

#[derive(Clone, Default, Deserialize)]
#[serde(deny_unknown_fields)]
struct Rule {
    /// 必ず書く
    required: Option<bool>,
    /// ほかの項目が、指定したいずれかの値の場合は必ず書く。複数の項目を指定した場合は、すべて満たすとき
    required_when: Option<IndexMap<String, Vec<String>>>,
    /// 書ける値
    values: Option<Vec<String>>,
    /// 一覧パネルでの並び順。小さいものから並べる
    order_in_list: Option<i64>,
    /// 仕様パネルでの並び順。小さいものから並べる
    order_in_popup: Option<i64>,
    /// 一覧パネルに表示しない
    hide_in_list: Option<bool>,
    /// 仕様パネルに表示しない
    hide_in_popup: Option<bool>,
}

/// 項目を表示する場所
#[derive(Clone, Copy)]
pub enum Place {
    /// 一覧パネル
    List,
    /// 仕様パネル
    Popup,
}

/// 説明の項目名
pub const DESCRIPTION: &str = "description";

impl Config {
    /// 設定ファイルを読み込み、これまでの設定(上の階層のもの)に重ねる。
    pub fn merge(&mut self, yaml: &str) -> Result<(), Vec<String>> {
        let config: Self = serde_saphyr::from_str(yaml).map_err(|e| vec![e.to_string()])?;
        self.screen.merge(&config.screen);
        self.elements.merge(&config.elements);

        let mut errors = config.screen.mistakes("screen", &self.screen);
        errors.extend(config.elements.mistakes("elements", &self.elements));
        for (field, rule) in &config.screen.0 {
            if rule.order_in_popup.is_some() || rule.hide_in_popup.is_some() {
                errors.push(format!(
                    "screen.{field}: 画面全体の情報は一覧パネルにだけ表示するため、order_in_popup と hide_in_popup は指定できません"
                ));
            }
        }
        if errors.is_empty() {
            Ok(())
        } else {
            Err(errors)
        }
    }
}

impl Rules {
    fn merge(&mut self, rules: &Self) {
        for (field, rule) in &rules.0 {
            self.0.entry(field.clone()).or_default().merge(rule);
        }
    }

    /// 指定した場所に表示する項目を、重複を除いて表示する順に返す。
    ///
    /// 並び順を省略した項目は、指定した項目の後ろに項目名の昇順で並べる。ただし、説明は先頭に置く。
    pub fn arrange<'a>(
        &self,
        place: Place,
        fields: impl IntoIterator<Item = &'a str>,
    ) -> Vec<String> {
        let rule = |field: &str| self.0.get(field);
        let mut fields: Vec<_> = fields
            .into_iter()
            .filter(|field| {
                let hidden = rule(field).and_then(|r| match place {
                    Place::List => r.hide_in_list,
                    Place::Popup => r.hide_in_popup,
                });
                hidden != Some(true)
            })
            .map(str::to_string)
            .collect();
        fields.sort_by_cached_key(|field| {
            let order = rule(field).and_then(|r| match place {
                Place::List => r.order_in_list,
                Place::Popup => r.order_in_popup,
            });
            let group = match order {
                None if field == DESCRIPTION => 0,
                Some(_) => 1,
                None => 2,
            };
            (group, order, field.clone())
        });
        fields.dedup();
        fields
    }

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
                None if rule.required == Some(true) => {
                    errors.push(format!("「{field}」がありません"))
                }
                None => {
                    if let Some(reason) = rule.required_reason(entry) {
                        errors.push(format!("{reason}場合は「{field}」が必要です"));
                    }
                }
            }
        }
        errors
    }

    /// 決して満たされない条件など、設定の書き間違いを返す。`merged` は、上の階層の設定に重ねた結果。
    ///
    /// 上の階層の条件に、このファイルで書けなくした値が残っていても、害はないため誤りとしない。
    fn mistakes(&self, section: &str, merged: &Self) -> Vec<String> {
        let mut errors = Vec::new();
        for (field, rule) in &self.0 {
            let mut report = |message: String| errors.push(format!("{section}.{field}: {message}"));
            if field == "extends" {
                report("extends には規則を指定できません".to_string());
            }
            let display = [
                rule.order_in_list.is_some(),
                rule.order_in_popup.is_some(),
                rule.hide_in_list.is_some(),
                rule.hide_in_popup.is_some(),
            ];
            if section == "elements" && field == "name" && display.contains(&true) {
                report("name は画面に表示しないため、表示の設定はできません".to_string());
            }
            if section == "screen" && field == "name" && display.contains(&true) {
                report("name は常に見出しに表示するため、表示の設定はできません".to_string());
            }
            if rule.values.as_ref().is_some_and(Vec::is_empty) {
                report("values に値がありません".to_string());
            }
            let Some(conditions) = &rule.required_when else {
                continue;
            };
            if rule.required == Some(true) {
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
                let Some(values) = merged.0.get(other).and_then(|r| r.values.as_ref()) else {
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
    fn merge(&mut self, rule: &Self) {
        // どちらも「必ず書く条件」なので、一方を書けば、上の階層の指定は両方とも置き換える
        if rule.required.is_some() || rule.required_when.is_some() {
            self.required = rule.required;
            self.required_when.clone_from(&rule.required_when);
        }
        if rule.values.is_some() {
            self.values.clone_from(&rule.values);
        }
        self.order_in_list = rule.order_in_list.or(self.order_in_list);
        self.order_in_popup = rule.order_in_popup.or(self.order_in_popup);
        self.hide_in_list = rule.hide_in_list.or(self.hide_in_list);
        self.hide_in_popup = rule.hide_in_popup.or(self.hide_in_popup);
    }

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

    /// 上の階層から順に重ねた設定
    fn config(yamls: &[&str]) -> Result<Config, Vec<String>> {
        let mut config = Config::default();
        for yaml in yamls {
            config.merge(yaml)?;
        }
        Ok(config)
    }

    fn check(entry: &str) -> Vec<String> {
        let entry: RawEntry = serde_saphyr::from_str(entry).unwrap();
        config(&[CONFIG]).unwrap().elements.check(&entry)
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
            "elements: {a: {order_in_list: 高}}",
            "elements: {name: {order_in_popup: 1}}",
            "elements: {name: {hide_in_list: true}}",
            "screen: {a: {hide_in_popup: true}}",
            "screen: {a: {order_in_popup: 1}}",
        ] {
            assert!(config(&[yaml]).is_err(), "{yaml}");
        }
    }

    #[test]
    fn 項目を場所ごとに並べ替え隠す項目を除く() {
        let upper = "
elements:
  甲: {order_in_list: 10, order_in_popup: 1}
  乙: {order_in_list: -1, order_in_popup: 2}
  同b: {order_in_list: 5}
  同a: {order_in_list: 5}
  一覧なし: {hide_in_list: true}
  説明なし: {hide_in_popup: true}
";
        let fields = [
            "う",
            "甲",
            "あ",
            "同b",
            "乙",
            "description",
            "一覧なし",
            "説明なし",
            "同a",
            "あ",
        ];
        let arrange = |yamls: &[&str], place| {
            let config = config(yamls).unwrap();
            config.elements.arrange(place, fields).join(" ")
        };
        assert_eq!(
            arrange(&[upper], Place::List),
            "description 乙 同a 同b 甲 あ う 説明なし"
        );
        assert_eq!(
            arrange(&[upper], Place::Popup),
            "description 甲 乙 あ う 一覧なし 同a 同b"
        );
        // 下の階層で書いたものだけが置き換わる。説明も並べ替えられる
        let lower = "
elements:
  乙: {order_in_list: 99}
  一覧なし: {hide_in_list: false}
  description: {order_in_list: 7, hide_in_popup: true}
";
        assert_eq!(
            arrange(&[upper, lower], Place::List),
            "同a 同b description 甲 乙 あ う 一覧なし 説明なし"
        );
        assert_eq!(
            arrange(&[upper, lower], Place::Popup),
            "甲 乙 あ う 一覧なし 同a 同b"
        );
    }

    #[test]
    fn 重ねると書いた規則だけが置き換わる() {
        let check = |lower: &str, entry: &str| {
            let entry: RawEntry = serde_saphyr::from_str(entry).unwrap();
            config(&[CONFIG, lower])
                .unwrap()
                .elements
                .check(&entry)
                .len()
        };
        let lower = "elements: {種別: {values: [入力, 表]}}";
        assert_eq!(check(lower, "{種別: 表}"), 0);
        assert_eq!(check(lower, "{種別: ボタン}"), 1);
        assert_eq!(check(lower, "{}"), 1); // 必須は引き継ぐ
        assert_eq!(check("elements: {種別: {required: false}}", "{}"), 0);
        // 上の階層の values にない値を、このファイルの条件に書いた場合は誤り
        assert!(config(&[CONFIG, "elements: {桁数: {required_when: {種別: [表]}}}"]).is_err());
        assert_eq!(
            check("elements: {桁数: {required: true}}", "{種別: ボタン}"),
            1
        );
        assert_eq!(
            check("elements: {桁数: {required: false}}", "{種別: 入力}"),
            0
        );
    }
}
