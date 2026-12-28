/** CLIが出力する仕様データ。cli/src/spec.rs の出力と対応する。 */
export interface Entry {
  /** MarkdownからCLIが変換したHTML */
  descriptionHtml: string;
  /** 自由項目。表示する順と、表示するかどうかは Spec.layout に従う */
  fields: [label: string, value: string][];
  /** 共通ファイルか部品ファイルだけに書かれた要素か。その画面で使っていなければ、一覧に載せない */
  common?: boolean;
}

/** 自由項目の名前。説明は DESCRIPTION で表す */
export type Label = string;
export const DESCRIPTION: Label = "description";

export interface Spec {
  screen: Entry & { name: string };
  /** 項目を表示する順。隠す項目は含まない */
  layout: {
    /** 画面全体の情報(一覧パネルの上部に表示する) */
    screen: Label[];
    /** 一覧パネルの表 */
    list: Label[];
    /** 仕様パネル */
    popup: Label[];
  };
  elements: Record<string, Entry>;
}

declare global {
  interface Window {
    __MOCK_SPEC__?: Spec;
  }
}
