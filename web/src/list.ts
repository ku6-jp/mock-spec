import { h } from "./dom";
import { DESCRIPTION, type Entry, type Label, type Spec } from "./spec";

/** 仕様に対応する要素の状態。空文字は、画面に表示されていることを表す。 */
export type Status = "" | "非表示" | "要素なし";

/** 一覧パネル。画面の仕様を表で表示する */
export class ListPanel {
  readonly el = h("section", "list");
  private readonly moveButton = h("button", "move");
  private readonly body = h("div", "body");
  private readonly tbody = h("tbody");
  private readonly rows = new Map<string, { row: HTMLElement; status: HTMLElement }>();
  /** 説明と自由項目の列。使っている行が1つもない列は隠す */
  private readonly columns = new Map<string, { cells: HTMLElement[]; keys: string[] }>();

  /**
   * onSelect には、選択を解除したときは null を渡す。
   * onMove は、上下を切り替えるボタンが押されたときに呼ぶ。
   */
  constructor(
    private readonly spec: Spec,
    private readonly onSelect: (key: string | null) => void,
    onMove: () => void,
    onClose: () => void,
  ) {
    const close = h("button", "close", "×");
    close.ariaLabel = "一覧を閉じる";
    close.addEventListener("click", onClose);
    this.moveButton.addEventListener("click", onMove);
    this.atTop = false;
    const header = h("header");
    header.append(h("h2", "", spec.screen.name), this.moveButton, close);
    this.body.append(...describe(spec.screen, spec.layout.screen), this.table(spec));
    this.el.ariaLabel = "仕様の一覧";
    this.el.append(header, this.body);
  }

  /** 画面の上側に表示しているか。false なら下側 */
  get atTop(): boolean {
    return this.el.classList.contains("top");
  }

  set atTop(atTop: boolean) {
    this.el.classList.toggle("top", atTop);
    this.moveButton.textContent = atTop ? "↓ 下に移す" : "↑ 上に移す";
  }

  setStatuses(statuses: Map<string, Status>): void {
    for (const [key, { row, status: cell }] of this.rows) {
      const status = statuses.get(key)!;
      if (cell.textContent !== status) cell.textContent = status;
      row.hidden = status === "要素なし" && this.spec.elements[key]!.common === true;
    }
    for (const { cells, keys } of this.columns.values()) {
      const hidden = keys.every((key) => this.rows.get(key)!.row.hidden);
      for (const cell of cells) cell.hidden = hidden;
    }
  }

  /** 行を keys の順に並べる。keys にない行は、その後ろに仕様データの順で並べる。 */
  sort(keys: Iterable<string>): void {
    const sorted = new Set([...keys, ...this.rows.keys()]);
    this.tbody.append(...[...sorted].flatMap((key) => this.rows.get(key)?.row ?? []));
  }

  select(selected: string | null): void {
    for (const [key, { row }] of this.rows) row.ariaSelected = String(key === selected);
  }

  /** パネルをDOM上で移すとスクロール位置が失われるため、移す処理を渡して復元する。 */
  keepScroll(move: () => void): void {
    const { scrollLeft, scrollTop } = this.body;
    move();
    this.body.scrollTo({ left: scrollLeft, top: scrollTop, behavior: "instant" });
  }

  private table(spec: Spec): HTMLTableElement {
    const entries = Object.entries(spec.elements);
    for (const label of spec.layout.list) {
      const used = ([, entry]: [string, Entry]) => label === DESCRIPTION || entry.fields.some(([l]) => l === label);
      const keys = entries.filter(used).map(([key]) => key);
      this.columns.set(label, { cells: [], keys });
    }

    const head = h("tr");
    for (const label of ["キー", "状態", ...this.columns.keys()]) {
      const cell = h("th", "", label === DESCRIPTION ? "説明" : label);
      cell.scope = "col";
      head.append(cell);
      this.columns.get(label)?.cells.push(cell);
    }
    const thead = h("thead");
    thead.append(head);
    for (const [key, entry] of entries) this.tbody.append(this.row(key, entry));
    const table = h("table", "specs");
    table.append(thead, this.tbody);
    return table;
  }

  private row(key: string, entry: Entry): HTMLTableRowElement {
    const row = h("tr");
    row.ariaSelected = "false";
    row.addEventListener("click", (e) => {
      // 説明文中のリンクや、文字列の範囲選択は、行の選択として扱わない
      if ((e.target as Element).closest("a") || getSelection()?.type === "Range") return;
      this.onSelect(row.ariaSelected === "true" ? null : key);
    });

    const keyCell = h("td");
    keyCell.append(h("button", "key", key)); // キーボードでも選択できるようにする
    const status = h("td", "status");
    row.append(keyCell, status);

    const values = new Map(entry.fields);
    for (const [label, { cells }] of this.columns) {
      const cell = label === DESCRIPTION ? h("td", "description") : h("td", "value", values.get(label));
      if (label === DESCRIPTION) cell.innerHTML = entry.descriptionHtml;
      cells.push(cell);
      row.append(cell);
    }
    this.rows.set(key, { row, status });
    return row;
  }
}

/**
 * labels の項目を、その順に表示する。要素の説明と、一覧の上部にある画面の情報で共用する。
 * 説明は長い文章になるため、自由項目の表とは分けて、項目名を付けずに表示する。
 */
export function describe(entry: Entry, labels: Label[]): HTMLElement[] {
  const values = new Map(entry.fields);
  const parts: HTMLElement[] = [];
  let fields: HTMLElement | null = null; // 続けて並ぶ自由項目をまとめる表
  for (const label of labels) {
    if (label === DESCRIPTION) {
      if (!entry.descriptionHtml) continue;
      const description = h("div", "description");
      description.innerHTML = entry.descriptionHtml;
      parts.push(description);
      fields = null;
    } else if (values.has(label)) {
      if (!fields) parts.push((fields = h("dl")));
      fields.append(h("dt", "", label), h("dd", "", values.get(label)));
    }
  }
  return parts;
}
