import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { test as base, expect, type Locator, type Page } from "@playwright/test";
import { SITE } from "./setup";

/** モックを開いたページ。仕様の表示はShadow DOM内にあるが、Playwrightのロケーターはそのまま届く。 */
export class Mock {
  readonly icons: Locator;
  readonly popups: Locator;
  readonly highlights: Locator;
  readonly list: Locator;
  readonly keys: Locator;

  constructor(readonly page: Page) {
    this.icons = page.locator(".icon");
    this.popups = page.locator(".popup:visible");
    this.highlights = page.locator(".highlight");
    this.list = page.locator(".list");
    this.keys = this.list.locator(".key:visible");
  }

  async open(file = "main.html"): Promise<void> {
    await this.page.goto(pathToFileURL(join(SITE, file)).href);
    await expect(this.icons.first()).toBeVisible();
  }

  icon(key: string): Locator {
    return this.page.locator(`.icon[title^="${key}の仕様"]`);
  }

  popup(key: string): Locator {
    return this.popups.filter({ has: this.page.locator(".key", { hasText: new RegExp(`^${key}$`) }) });
  }

  row(key: string): Locator {
    return this.list.locator(".specs > tbody > tr").filter({
      has: this.page.locator(".key", { hasText: new RegExp(`^${key}$`) }),
    });
  }

  button(name: string): Locator {
    return this.page.locator(".toolbar button", { hasText: name });
  }

  /** モーダルの開閉 */
  async dialog(open: boolean): Promise<void> {
    await this.page.evaluate((open) => {
      const dialog = document.querySelector("dialog")!;
      if (open) dialog.showModal();
      else dialog.close();
    }, open);
  }

  /** 画面の先頭に要素を加える */
  async prepend(html: string): Promise<void> {
    await this.page.evaluate((html) => document.querySelector("main")!.insertAdjacentHTML("afterbegin", html), html);
  }
}

/** main.html を開いた状態で始め、ページでエラーが起きていないことを最後に確かめる。 */
export const test = base.extend<{ mock: Mock }>({
  mock: async ({ page }, use) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const mock = new Mock(page);
    await mock.open();
    await use(mock);
    expect(errors).toEqual([]);
  },
});

export { expect };
