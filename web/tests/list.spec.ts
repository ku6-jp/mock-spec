import { expect, type Mock, test } from "./mock";

const columns = (mock: Mock) => mock.list.locator(".specs > thead th:visible");
const selected = (mock: Mock) => mock.page.locator(".highlight.selected");

/** 選択した要素が、画面内で一覧に隠れていないこと */
async function expectUncovered(mock: Mock, count: number): Promise<void> {
  await expect(selected(mock)).toHaveCount(count);
  await expect
    .poll(async () => {
      const list = (await mock.list.boundingBox())!;
      const boxes = await Promise.all((await selected(mock).all()).map((el) => el.boundingBox()));
      return boxes.every((box) => {
        const y = box!.y + box!.height / 2;
        return y >= 0 && y <= 800 && (y < list.y || y > list.y + list.height);
      });
    })
    .toBe(true);
}

test.beforeEach(async ({ mock }) => {
  await expect(mock.list).toBeHidden();
  await mock.button("一覧").click();
});

test("画面の情報と要素の仕様を、YAMLの順に表示する", async ({ mock }) => {
  await expect(mock.list).toContainText("テスト画面");
  await expect(mock.list).toContainText("画面の説明。");
  await expect(mock.keys).toHaveText(["logo", "user", "submit", "notice", "not-in-mock", "in-dialog"]);
  await expect(columns(mock)).toHaveText(["キー", "状態", "説明", "種別", "活性条件", "必須"]);
  await expect(mock.list).not.toContainText("送信ボタンの名称");
});

test("要素の状態を表示し、変化に追従する", async ({ mock }) => {
  const status = (key: string) => mock.row(key).locator(".status");
  await expect(status("logo")).toHaveText("");
  await expect(status("not-in-mock")).toHaveText("要素なし");
  await expect(status("in-dialog")).toHaveText("非表示");
  await mock.dialog(true);
  await expect(status("in-dialog")).toHaveText("");
});

test("画面外にあるだけの要素は、非表示としない", async ({ mock }) => {
  await mock.page.evaluate(() => (document.querySelector("main")!.style.marginTop = "3000px"));
  await expect(mock.icons).toHaveCount(0);
  await expect(mock.row("user").locator(".status")).toHaveText("");
});

test("共通の仕様に差分を重ねて表示する", async ({ mock }) => {
  await expect(mock.row("logo")).toContainText("共通の説明。");
  await expect(mock.row("logo")).toContainText("常に非活性");
});

test("使っていない共通の仕様は、行も列も出さない", async ({ mock }) => {
  await expect(mock.row("search")).toBeHidden();
  await mock.prepend('<input data-spec="search">');
  await expect(mock.row("search")).toBeVisible();
  await expect(columns(mock)).toContainText(["最大文字数"]);
});

test("行を選ぶと、要素を一覧に隠れない位置で強調する", async ({ mock }) => {
  await mock.row("logo").click();
  await expectUncovered(mock, 1);
  // 下にある要素では一覧が上へ移り、上にある要素では下へ戻る
  await mock.page.evaluate(() => (document.querySelector("ul")!.style.marginTop = "300px"));
  await mock.row("notice").click();
  await expectUncovered(mock, 3);
  await expect(mock.list).toHaveClass(/top/);
  await mock.row("logo").click();
  await expectUncovered(mock, 1);
  await expect(mock.list).not.toHaveClass(/top/);
});

test("行を選ぶと、画面外の要素までスクロールする", async ({ mock }) => {
  await mock.page.evaluate(() => (document.querySelector("main")!.style.marginTop = "3000px"));
  await mock.row("user").click();
  await expectUncovered(mock, 1);
});

test("選択は、再クリックか一覧を閉じると解除される", async ({ mock }) => {
  await mock.row("user").click();
  await expect(selected(mock)).toHaveCount(1);
  await mock.row("user").click();
  await expect(selected(mock)).toHaveCount(0);
  await mock.row("user").click();
  await mock.list.locator(".close").click();
  await expect(mock.list).toBeHidden();
  await expect(selected(mock)).toHaveCount(0);
});

test("キーボードで行を選べる", async ({ mock }) => {
  await mock.row("user").locator(".key").focus();
  await mock.page.keyboard.press("Enter");
  await expect(selected(mock)).toHaveCount(1);
});

test("要素のない行を選んでもエラーにならない", async ({ mock }) => {
  await mock.row("not-in-mock").click();
  await expect(mock.row("not-in-mock")).toHaveAttribute("aria-selected", "true");
  await expect(selected(mock)).toHaveCount(0);
});

test("モーダルを開いても、一覧を操作できスクロール位置も保つ", async ({ mock }) => {
  const body = mock.list.locator(".body");
  await body.evaluate((el) => (el.scrollTop = 60));
  await mock.dialog(true);
  await expect(mock.icons).toHaveCount(1);
  expect(await body.evaluate((el) => el.scrollTop)).toBe(60);
  await mock.row("in-dialog").click();
  await expectUncovered(mock, 1);
});

test("一覧を開いても、モックの配置は変わらない", async ({ mock }) => {
  const layout = () =>
    mock.page.evaluate(() => [...document.querySelectorAll("main, main *")].map((el) => el.getBoundingClientRect().toJSON()));
  const opened = await layout();
  await mock.button("一覧").click();
  await expect(mock.list).toBeHidden();
  expect(await layout()).toEqual(opened);
});
