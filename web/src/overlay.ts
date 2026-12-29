import { h, place, setStyle } from "./dom";
import { clamp, findIconPlace, findPlace, type Point } from "./layout";
import { describe, ListPanel, type Status } from "./list";
import { type Edge, isMainScroller, scrollEdge } from "./scroll";
import type { Entry, Spec } from "./spec";
import { css } from "./style";
import { isRendered, visibleRect } from "./visibility";

const ATTR = "data-spec";
const ICON_SIZE = 20;

/** 開いている仕様パネル。要素が見えていない間は隠しておき、見えたら再び表示する。 */
interface Popup {
  el: HTMLElement;
  /** アイコンと説明を結ぶ線 */
  line: HTMLElement;
  /** アイコンから見た位置。null なら次の描画で決める */
  offset: Point | null;
}

/** モックの上に重ねて、仕様アイコンと説明を表示する。モック自体のDOMやスタイルは変更しない。 */
export class Overlay {
  private readonly host = document.createElement("mock-spec-overlay");
  private readonly layer = h("div", "layer");
  private readonly toggle = h("button", "toggle", "仕様");
  private readonly icons = new Map<string, HTMLButtonElement>();
  private highlights: HTMLElement[] = [];
  private readonly popups = new Map<string, Popup>();
  private readonly toolbar = h("div", "toolbar");
  private readonly list: ListPanel;
  private readonly listToggle = h("button", "", "一覧");
  /** 一覧の普段の位置。手動で切り替えると変わる */
  private listHome: "top" | "bottom" = "bottom";
  /** 最後にスクロールされた、画面の主要な部分 */
  private scroller: Element | null = null;
  private readonly edges = new WeakMap<Element, Edge>();
  /** 一覧で選択中のキー */
  private selected: string | null = null;
  private enabled = true;

  constructor(private readonly spec: Spec) {
    const style = document.createElement("style");
    style.textContent = css;
    this.host.attachShadow({ mode: "open" }).append(style, this.layer);
    this.host.setAttribute("popover", "manual");

    this.toggle.title = "仕様アイコンの表示/非表示";
    this.toggle.ariaPressed = "true";
    this.toggle.addEventListener("click", () => this.setEnabled(!this.enabled));
    const openAll = h("button", "", "全て開く");
    openAll.addEventListener("click", () => this.openAll());
    const closeAll = h("button", "", "全て閉じる");
    closeAll.addEventListener("click", () => this.closeAll());
    this.listToggle.ariaPressed = "false";
    this.listToggle.addEventListener("click", () => this.setListOpen(this.list.el.hidden === true));
    this.toolbar.append(this.listToggle, openAll, closeAll, this.toggle);
    this.list = new ListPanel(
      spec,
      (key) => this.select(key),
      () => {
        this.listHome = this.list.atTop ? "bottom" : "top";
        this.moveList(!this.list.atTop);
      },
      () => this.setListOpen(false),
    );
    this.list.el.hidden = true;
    this.layer.append(this.list.el, this.toolbar);
    window.addEventListener("resize", () => this.rearrange());
    // 画面内の要素のスクロールも受け取れるよう、キャプチャする
    document.addEventListener("scroll", (e) => this.onScroll(e.target), true);

    // 「外側をクリックしたら閉じる」などのモック側の処理を誤って動かさない
    for (const type of ["pointerdown", "pointerup", "mousedown", "mouseup", "click", "keydown", "keyup"]) {
      this.host.addEventListener(type, (e) => e.stopPropagation());
    }
    this.layer.addEventListener("mousedown", (e) => {
      if ((e.target as Element).closest("button")) e.preventDefault(); // モック側のフォーカスを奪わない
    });
    window.addEventListener(
      "keydown",
      (e) => {
        if (e.key !== "Escape" || ![...this.popups.values()].some((p) => !p.el.hidden)) return;
        this.closeAll();
        e.preventDefault();
        e.stopImmediatePropagation();
      },
      true,
    );
  }

  start(): void {
    // アニメーションやスクロール、要素の増減のすべてに追従するため、描画のたびに配置し直す
    const tick = () => {
      this.update();
      requestAnimationFrame(tick);
    };
    tick();
  }

  private setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.toggle.ariaPressed = String(enabled);
    for (const button of this.toolbar.querySelectorAll("button")) {
      if (button !== this.toggle) button.hidden = !enabled;
    }
    if (!enabled) {
      this.closeAll();
      this.setListOpen(false);
    }
  }

  private setListOpen(open: boolean): void {
    this.list.el.hidden = !open;
    if (open) {
      // 開いている間に行が動かないよう、開くときにだけ、モックのHTMLに書かれた順に並べる
      this.list.sort([...document.querySelectorAll(`[${ATTR}]`)].map((el) => el.getAttribute(ATTR)!));
      const scroller = this.scroller ?? document.scrollingElement;
      this.list.atTop = this.listHome === "top" || (scroller !== null && scrollEdge(scroller) === "bottom");
    }
    this.listToggle.ariaPressed = String(open);
    if (!open) this.select(null);
    this.rearrange();
  }

  private moveList(top: boolean): void {
    if (this.list.atTop === top) return;
    this.list.atTop = top;
    this.rearrange();
  }

  /**
   * 下端付近までスクロールしたら、下の要素が隠れないよう一覧を上側へ移し、上端付近まで戻ったら普段の位置に戻す。
   * 端にいる間に手動で切り替えた位置を保つため、端に着いたときだけ動かす。
   */
  private onScroll(target: EventTarget | null): void {
    const el = target instanceof Element ? target : document.scrollingElement;
    if (!el || !isMainScroller(el)) return;
    this.scroller = el;
    const edge = scrollEdge(el);
    if (edge === this.edges.get(el)) return;
    this.edges.set(el, edge);
    if (this.list.el.hidden) return;
    if (edge === "bottom") this.moveList(true);
    else if (edge === "top") this.moveList(this.listHome === "top");
  }

  /** 一覧で選択した要素を強調し、見える位置まで動かす。 */
  private select(key: string | null): void {
    this.selected = key;
    this.list.select(key);
    if (key === null) return;
    const els = [...document.querySelectorAll(`[${ATTR}="${CSS.escape(key)}"]`)].filter(isRendered);
    if (els.length === 0) return;
    els[0]!.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });

    // このスクロールで端に着いても、選択した要素に合わせた一覧の位置を優先する
    for (let node: Element | null = els[0]!; node; node = node.parentElement) this.edges.set(node, scrollEdge(node));

    // スクロールしても一覧に隠れる場合は、一覧を反対側へ移す
    const height = this.list.el.offsetHeight;
    const centers = els.map((el) => {
      const { top, bottom } = el.getBoundingClientRect();
      return (top + bottom) / 2;
    });
    const hiddenByTop = centers.filter((y) => y >= 0 && y <= height).length;
    const hiddenByBottom = centers.filter((y) => y >= window.innerHeight - height && y <= window.innerHeight).length;
    if (hiddenByTop !== hiddenByBottom) this.moveList(hiddenByTop < hiddenByBottom);
  }

  /** 説明の位置を、次の描画で決め直す。 */
  private rearrange(): void {
    for (const popup of this.popups.values()) popup.offset = null;
  }

  private update(): void {
    this.attach();

    const targets = new Map<string, DOMRect[]>();
    const present = new Map<string, boolean>(); // モックにあるキーと、表示されているかどうか
    if (this.enabled) {
      for (const el of document.querySelectorAll(`[${ATTR}]`)) {
        const key = el.getAttribute(ATTR)!;
        present.set(key, present.get(key) || isRendered(el));
        const rect = visibleRect(el, this.host);
        if (!rect) continue;
        const rects = targets.get(key);
        if (rects) rects.push(rect);
        else targets.set(key, [rect]);
      }
    }

    for (const [key, icon] of this.icons) {
      if (targets.has(key)) continue;
      icon.remove();
      this.icons.delete(key);
    }

    // 同じキーの要素が複数あるときは、見えている最初の要素にだけ付ける
    const placed: Point[] = [];
    for (const [key, rects] of targets) {
      const rect = rects[0]!;
      const corner = {
        left: clamp(rect.right - ICON_SIZE / 2, 0, window.innerWidth - ICON_SIZE),
        top: clamp(rect.top - ICON_SIZE / 2, 0, window.innerHeight - ICON_SIZE),
      };
      const p = findIconPlace(corner, ICON_SIZE, placed);
      placed.push(p);
      place(this.icons.get(key) ?? this.addIcon(key), p.left, p.top);
    }
    const highlighted = new Set(this.popups.keys());
    if (this.selected !== null) highlighted.add(this.selected);
    this.updateHighlights(
      [...highlighted].flatMap((key) =>
        (targets.get(key) ?? []).map((rect) => ({ rect, selected: key === this.selected })),
      ),
    );
    this.updateList(present);
    this.placePopups();
  }

  /**
   * モーダルの <dialog> が開いている間は、その外側を操作できない。
   * 開いているときはその中へ移し、最前面(top layer)に出し直す。
   */
  private attach(): void {
    const parent = [...document.querySelectorAll("dialog:modal")].at(-1) ?? document.documentElement;
    if (this.host.parentNode !== parent) this.list.keepScroll(() => this.show(parent));
    else if (!this.host.matches(":popover-open")) this.host.showPopover();
  }

  private show(parent: Element): void {
    parent.append(this.host);
    this.host.showPopover();
  }

  private updateList(present: Map<string, boolean>): void {
    const open = !this.list.el.hidden;
    const bottom = open && !this.list.atTop ? this.list.el.offsetHeight : 0;
    setStyle(this.toolbar, "bottom", `${bottom + 12}px`);
    if (!open) return;
    const statuses = new Map<string, Status>();
    for (const key of Object.keys(this.spec.elements)) {
      const rendered = present.get(key);
      statuses.set(key, rendered === undefined ? "要素なし" : rendered ? "" : "非表示");
    }
    this.list.setStatuses(statuses);
  }

  private addIcon(key: string): HTMLButtonElement {
    const entry = this.entry(key);
    const icon = h("button", entry ? "icon" : "icon missing", entry ? "i" : "!");
    icon.ariaLabel = entry ? `${key}の仕様` : `${key}の仕様がありません`;
    icon.title = icon.ariaLabel;
    icon.addEventListener("click", () => (this.popups.has(key) ? this.close(key) : this.open(key)));
    this.icons.set(key, icon);
    this.layer.append(icon);
    return icon;
  }

  private entry(key: string): Entry | undefined {
    return Object.hasOwn(this.spec.elements, key) ? this.spec.elements[key] : undefined;
  }

  /** 仕様のある要素の説明をすべて開く。画面外や閉じたモーダル内の要素の説明は、見えた時点で表示される。 */
  private openAll(): void {
    for (const el of document.querySelectorAll(`[${ATTR}]`)) {
      const key = el.getAttribute(ATTR)!;
      if (this.entry(key) && !this.popups.has(key)) this.open(key);
    }
  }

  private open(key: string): void {
    const entry = this.entry(key);
    const closeButton = h("button", "close", "×");
    closeButton.ariaLabel = "閉じる";
    closeButton.addEventListener("click", () => this.close(key));
    const header = h("header");
    header.append(h("div", "key", key), closeButton);

    const el = h("section", "popup");
    el.append(header);
    if (entry) {
      el.append(...describe(entry, this.spec.layout.popup));
    } else {
      el.append(h("p", "", "このキーは仕様書(YAML)に書かれていません。"));
    }
    // 重なったときは、触れたものを手前に出す
    el.addEventListener("pointerdown", () => {
      for (const { el: other } of this.popups.values()) other.classList.toggle("front", other === el);
    });
    const line = h("div", "line");
    this.layer.append(line, el);
    this.popups.set(key, { el, line, offset: null });
  }

  private close(key: string): void {
    const popup = this.popups.get(key);
    popup?.el.remove();
    popup?.line.remove();
    this.popups.delete(key);
  }

  private closeAll(): void {
    for (const key of [...this.popups.keys()]) this.close(key);
  }

  private updateHighlights(targets: { rect: DOMRect; selected: boolean }[]): void {
    while (this.highlights.length > targets.length) this.highlights.pop()!.remove();
    while (this.highlights.length < targets.length) {
      const box = h("div", "highlight");
      this.highlights.push(box);
      this.layer.prepend(box);
    }
    targets.forEach(({ rect, selected }, i) => {
      const box = this.highlights[i]!;
      box.classList.toggle("selected", selected);
      place(box, rect.left, rect.top);
      setStyle(box, "width", `${rect.width}px`);
      setStyle(box, "height", `${rect.height}px`);
    });
  }

  private placePopups(): void {
    const unplaced: [Popup, DOMRect][] = [];
    for (const [key, popup] of this.popups) {
      const icon = this.icons.get(key)?.getBoundingClientRect();
      popup.el.hidden = popup.line.hidden = !icon;
      if (!icon) popup.offset = null;
      else if (popup.offset) movePopup(popup, icon, popup.offset);
      else unplaced.push([popup, icon]);
    }
    if (unplaced.length === 0) return;

    const targets = this.highlights.map((el) => el.getBoundingClientRect());
    const obstacles = [this.toolbar, this.list.el, ...this.icons.values()].map((el) => el.getBoundingClientRect());
    for (const popup of this.popups.values()) {
      if (popup.offset) obstacles.push(popup.el.getBoundingClientRect());
    }
    for (const [popup, icon] of unplaced) {
      const { left, top } = findPlace(icon, popup.el.offsetWidth, popup.el.offsetHeight, obstacles, targets);
      popup.offset = { left: left - icon.left, top: top - icon.top };
      movePopup(popup, icon, popup.offset);
      obstacles.push(popup.el.getBoundingClientRect());
    }
  }
}

/** 説明をアイコンからの相対位置に動かし、アイコンと線で結ぶ。 */
function movePopup({ el, line }: Popup, icon: DOMRect, offset: Point): void {
  const left = icon.left + offset.left;
  const top = icon.top + offset.top;
  place(el, left, top);

  const x = icon.left + icon.width / 2;
  const y = icon.top + icon.height / 2;
  const dx = clamp(x, left, left + el.offsetWidth) - x;
  const dy = clamp(y, top, top + el.offsetHeight) - y;
  place(line, x, y);
  setStyle(line, "width", `${Math.hypot(dx, dy)}px`);
  setStyle(line, "transform", `rotate(${Math.atan2(dy, dx)}rad)`);
}
