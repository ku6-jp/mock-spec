import { expect, test } from "./mock";

test("説明と自由項目を表示し、名称は表示しない", async ({ mock }) => {
  await mock.icon("submit").click();
  const popup = mock.popup("submit");
  await expect(popup.locator("li")).toHaveCount(2);
  await expect(popup.locator("table")).toHaveCount(1);
  await expect(popup.locator("dl")).toContainText("ボタン");
  await expect(popup).not.toContainText("送信ボタンの名称");
});

test("自由項目を設定した順に表示し、隠す項目は表示しない", async ({ mock }) => {
  await mock.icon("user").click();
  // 説明の前後で、自由項目の表が分かれる
  await expect(mock.popup("user").locator("> :not(header)")).toHaveText([
    "必須はい",
    "IDを入力する。",
    "種別入力欄内部メモ一覧では隠す",
  ]);
});

test("同じキーの要素をすべて強調する", async ({ mock }) => {
  await mock.icon("notice").click();
  await expect(mock.highlights).toHaveCount(3);
});

test("複数を同時に開き、個別に閉じられる", async ({ mock }) => {
  await mock.icon("logo").click();
  await mock.icon("user").click();
  await expect(mock.popups).toHaveCount(2);
  await mock.popup("user").locator(".close").click();
  await expect(mock.popup("user")).toHaveCount(0);
  await expect(mock.popup("logo")).toBeVisible();
  await mock.icon("logo").click();
  await expect(mock.popups).toHaveCount(0);
});

test("「全て開く」は、仕様のある要素の説明を重ならないように開く", async ({ mock }) => {
  await mock.icon("logo").click();
  await mock.button("全て開く").click();
  await expect(mock.popups).toHaveCount(4); // logo, user, submit, notice
  await expect(mock.popup("unknown")).toHaveCount(0);

  const boxes = await mock.popups.evaluateAll((els) =>
    els.map((el) => {
      const { left, top, right, bottom } = el.getBoundingClientRect();
      return { left, top, right, bottom };
    }),
  );
  for (const [i, a] of boxes.entries()) {
    expect(a.left >= 0 && a.top >= 0 && a.right <= 1280 && a.bottom <= 800).toBe(true);
    for (const b of boxes.slice(i + 1)) {
      expect(a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom).toBe(false);
    }
  }
});

test("「全て開く」の後に見えた要素の説明も表示する", async ({ mock }) => {
  await mock.button("全て開く").click();
  await mock.dialog(true);
  await expect(mock.popups).toHaveCount(1);
  await expect(mock.popup("in-dialog")).toBeVisible();
  await mock.dialog(false);
  await expect(mock.popups).toHaveCount(4);
});

test("スクロールで見えなくなった説明は隠し、戻すと表示する", async ({ mock }) => {
  await mock.page.evaluate(() => (document.querySelector("main")!.style.paddingBottom = "3000px"));
  await mock.icon("logo").click();
  await mock.page.evaluate(() => scrollTo(0, 2000));
  await expect(mock.popups).toHaveCount(0);
  await mock.page.evaluate(() => scrollTo(0, 0));
  await expect(mock.popup("logo")).toBeVisible();
});

test("「全て閉じる」で、強調と線も消える", async ({ mock }) => {
  await mock.button("全て開く").click();
  await expect(mock.highlights).toHaveCount(6);
  await mock.button("全て閉じる").click();
  await expect(mock.popups).toHaveCount(0);
  await expect(mock.highlights).toHaveCount(0);
  await expect(mock.page.locator(".line")).toHaveCount(0);
});

test("Escは説明をすべて閉じ、モックのモーダルは閉じない", async ({ mock }) => {
  await mock.button("全て開く").click();
  await mock.dialog(true);
  await expect(mock.popup("in-dialog")).toBeVisible();
  await mock.page.keyboard.press("Escape");
  await expect(mock.popups).toHaveCount(0);
  await expect(mock.page.locator("dialog")).toHaveAttribute("open");
  await mock.page.keyboard.press("Escape");
  await expect(mock.page.locator("dialog")).not.toHaveAttribute("open");
});

test("操作しても、モック側のクリック処理を動かさない", async ({ mock }) => {
  await mock.page.evaluate(() => document.addEventListener("click", () => document.body.setAttribute("data-clicked", "")));
  await mock.icon("logo").click();
  await mock.popup("logo").click();
  await expect(mock.page.locator("body")).not.toHaveAttribute("data-clicked");
});
