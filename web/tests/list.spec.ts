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

test("画面の情報と要素の仕様を表示する", async ({ mock }) => {
  await expect(mock.list).toContainText("テスト画面");
  await expect(mock.list.locator(".body > :not(table)")).toHaveText(["作成者担当者", "画面の説明。", "版初版"]);
  await expect(mock.keys).toHaveText(["logo", "user", "submit", "notice", "in-dialog", "not-in-mock"]);
  await expect(columns(mock)).toHaveText(["キー", "状態", "種別", "説明", "必須", "一覧だけ", "活性条件"]);
  await expect(mock.list).not.toContainText("送信ボタンの名称");
});

test("一覧で隠す項目を表示しない", async ({ mock }) => {
  await expect(mock.row("user").locator("td")).toHaveText(["user", "", "入力欄", "IDを入力する。", "はい", "説明では隠す", "", ""]);
  await expect(mock.list).not.toContainText("内部メモ");
  await expect(mock.list).not.toContainText("一覧では隠す");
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

test.describe("一覧の上下の位置", () => {
  const atTop = /top/;
  const scroll = (mock: Mock, y: number) => mock.page.evaluate((y) => scrollTo(0, y), y);

  test.beforeEach(async ({ mock }) => {
    await mock.page.evaluate(() => (document.querySelector("main")!.style.paddingBottom = "3000px"));
  });

  test("手動で切り替えられ、閉じて開き直しても保つ", async ({ mock }) => {
    await mock.list.locator(".move").click();
    await expect(mock.list).toHaveClass(atTop);
    await mock.button("一覧").click();
    await mock.button("一覧").click();
    await expect(mock.list).toHaveClass(atTop);
    await mock.list.locator(".move").click();
    await expect(mock.list).not.toHaveClass(atTop);
  });

  test("下端付近までスクロールすると上へ、上端に戻すと下へ移る", async ({ mock }) => {
    await scroll(mock, 1000);
    await mock.page.waitForTimeout(100);
    await expect(mock.list).not.toHaveClass(atTop);
    await scroll(mock, 99999);
    await expect(mock.list).toHaveClass(atTop);
    await scroll(mock, 1000); // 途中では動かさない
    await mock.page.waitForTimeout(100);
    await expect(mock.list).toHaveClass(atTop);
    await scroll(mock, 0);
    await expect(mock.list).not.toHaveClass(atTop);
  });

  test("下端で手動で下へ移すと、その位置を保つ", async ({ mock }) => {
    await scroll(mock, 99999);
    await expect(mock.list).toHaveClass(atTop);
    await mock.list.locator(".move").click();
    await mock.page.mouse.move(600, 100);
    await mock.page.mouse.wheel(0, -20);
    await mock.page.waitForTimeout(100);
    await expect(mock.list).not.toHaveClass(atTop);
  });

  test("手動で上へ移した場合は、上端に戻しても上のまま", async ({ mock }) => {
    await mock.list.locator(".move").click();
    await scroll(mock, 99999);
    await scroll(mock, 0);
    await mock.page.waitForTimeout(100);
    await expect(mock.list).toHaveClass(atTop);
  });

  test("下端にいるときに開くと、上側に出る", async ({ mock }) => {
    await mock.button("一覧").click();
    await scroll(mock, 99999);
    await mock.button("一覧").click();
    await expect(mock.list).toHaveClass(atTop);
  });

  test("画面内のスクロール領域にも対応し、小さな領域は無視する", async ({ mock }) => {
    await mock.page.evaluate(() => {
      document.body.innerHTML =
        '<div id="main" style="height:100vh;overflow:auto"><div id="small" style="width:200px;height:100px;overflow:auto"><p style="height:900px"></p></div><p style="height:3000px"></p></div>';
      document.querySelector("#small")!.scrollTop = 9999;
    });
    await mock.page.waitForTimeout(100);
    await expect(mock.list).not.toHaveClass(atTop);
    await mock.page.evaluate(() => (document.querySelector("#main")!.scrollTop = 99999));
    await expect(mock.list).toHaveClass(atTop);
  });

  test("行の選択で下端に着いても、選んだ要素を隠さない", async ({ mock }) => {
    // 選ぶと下端までスクロールし、要素は画面の上のほうに来る
    await mock.page.evaluate(() => {
      const main = document.querySelector("main")!;
      main.style.cssText = "margin-top:2000px;padding-bottom:500px";
    });
    for (const key of ["logo", "user", "submit"]) {
      await mock.row(key).click();
      await mock.page.waitForTimeout(100);
      await expectUncovered(mock, 1);
    }
  });
});

test("部品ファイルの要素は、モックにあるものだけを載せ、共通ファイルの要素と区別せずHTMLの順に並べる", async ({ mock }) => {
  await mock.open("sub/page.html");
  await mock.button("一覧").click();
  await expect(mock.keys).toHaveText(["search", "order-number"]);
  await expect(mock.row("order-number")).toContainText("部品ファイルの説明。");
});

test("行の順は一覧を開くときに決め、開いている間は並べ替えない", async ({ mock }) => {
  const before = ["logo", "user", "submit", "notice", "in-dialog", "not-in-mock"];
  await expect(mock.keys).toHaveText(before);
  await mock.page.evaluate(() => {
    document.querySelector("main")!.insertAdjacentHTML("afterbegin", '<p data-spec="not-in-mock">追加</p>');
  });
  await expect(mock.row("not-in-mock").locator(".status")).toHaveText("");
  await expect(mock.keys).toHaveText(before);
  await mock.button("一覧").click();
  await mock.button("一覧").click();
  await expect(mock.keys).toHaveText(["not-in-mock", "logo", "user", "submit", "notice", "in-dialog"]);
});
