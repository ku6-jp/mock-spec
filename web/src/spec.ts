/** CLIが出力する仕様データ。cli/src/spec.rs の出力と対応する。 */
export interface Entry {
  /** MarkdownからCLIが変換したHTML */
  descriptionHtml: string;
  /** 自由項目。YAMLに書いた順に並ぶ */
  fields: [label: string, value: string][];
}

export interface Spec {
  screen: Entry & { name: string };
  elements: Record<string, Entry>;
}

declare global {
  interface Window {
    __MOCK_SPEC__?: Spec;
  }
}
