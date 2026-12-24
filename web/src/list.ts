import { h } from "./dom";
import type { Entry, Spec } from "./spec";

/** 仕様に対応する要素の状態。空文字は、画面に表示されていることを表す。 */
export type Status = "" | "非表示" | "要素なし";

/** 画面の仕様を表で一覧表示するパネル */
export class ListPanel {
  readonly el = h("section", "list");
  private readonly body = h("div", "body");
  private readonly rows = new Map<string, { row: HTMLElement; status: HTMLElement }>();
  /** 自由項目の列。使っている行が1つもない列は隠す */
  private readonly columns = new Map<string, { cells: HTMLElement[]; keys: string[] }>();

  /** onSelect には、選択を解除したときは null を渡す */
  constructor(
    private readonly spec: Spec,
    private readonly onSelect: (key: string | null) => void,
    onClose: () => void,
  ) {
    const close = h("button", "close", "×");
    close.ariaLabel = "一覧を閉じる";
    close.addEventListener("click", onClose);
    const header = h("header");
    header.append(h("h2", "", spec.screen.name), close);
    this.body.append(...describe(spec.screen), this.table(spec));
    this.el.ariaLabel = "仕様の一覧";
    this.el.append(header, this.body);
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
    for (const [key, entry] of entries) {
      for (const [label] of entry.fields) {
        const column = this.columns.get(label);
        if (column) column.keys.push(key);
        else this.columns.set(label, { cells: [], keys: [key] });
      }
    }

    const head = h("tr");
    for (const label of ["キー", "状態", "説明", ...this.columns.keys()]) {
      const cell = h("th", "", label);
      cell.scope = "col";
      head.append(cell);
      this.columns.get(label)?.cells.push(cell);
    }
    const thead = h("thead");
    thead.append(head);
    const tbody = h("tbody");
    for (const [key, entry] of entries) tbody.append(this.row(key, entry));
    const table = h("table", "specs");
    table.append(thead, tbody);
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
    const description = h("td", "description");
    description.innerHTML = entry.descriptionHtml;
    row.append(keyCell, status, description);

    const values = new Map(entry.fields);
    for (const [label, { cells }] of this.columns) {
      const cell = h("td", "value", values.get(label));
      cells.push(cell);
      row.append(cell);
    }
    this.rows.set(key, { row, status });
    return row;
  }
}

/** 説明と自由項目の表示。要素の説明と、一覧の上部にある画面の情報で共用する。 */
export function describe(entry: Entry): HTMLElement[] {
  const description = h("div", "description");
  description.innerHTML = entry.descriptionHtml;
  if (entry.fields.length === 0) return [description];
  const fields = h("dl");
  for (const [label, value] of entry.fields) fields.append(h("dt", "", label), h("dd", "", value));
  return [description, fields];
}
