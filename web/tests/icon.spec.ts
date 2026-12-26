import { expect, test } from "./mock";

test("見えている要素にだけ、キーごとに1つのアイコンを付ける", async ({ mock }) => {
  await expect(mock.icons).toHaveCount(5); // logo, user, submit, notice, unknown
  await expect(mock.icon("notice")).toHaveCount(1);
  await expect(mock.icon("in-dialog")).toHaveCount(0);
});

test("仕様のない要素は警告する", async ({ mock }) => {
  await expect(mock.page.locator(".icon.missing")).toHaveCount(1);
  await mock.icon("unknown").click();
  await expect(mock.popup("unknown")).toContainText("仕様書(YAML)に書かれていません");
});

test("要素の追加と削除に追従する", async ({ mock }) => {
  await mock.prepend('<p id="added" data-spec="search">追加</p>');
  await expect(mock.icon("search")).toBeVisible();
  await mock.page.evaluate(() => document.querySelector("#added")!.remove());
  await expect(mock.icon("search")).toHaveCount(0);
});

test("モーダルを開いている間は、モーダル内だけに付ける", async ({ mock }) => {
  await mock.dialog(true);
  await expect(mock.icons).toHaveCount(1);
  await mock.icon("in-dialog").click();
  await expect(mock.popup("in-dialog")).toBeVisible();
  await mock.dialog(false);
  await expect(mock.icons).toHaveCount(5);
});

test("固定表示の要素で作ったモーダルの裏は隠す", async ({ mock }) => {
  await mock.page.evaluate(() =>
    document.body.insertAdjacentHTML(
      "beforeend",
      '<div style="position:fixed;inset:0;background:#0008"><button data-spec="search">中</button></div>',
    ),
  );
  await expect(mock.icons).toHaveCount(1);
  await expect(mock.icon("search")).toBeVisible();
});

test("スクロール領域の外に出ている要素には付けない", async ({ mock }) => {
  await mock.prepend(
    '<div id="box" style="height:50px;overflow:auto"><div style="height:200px"></div><p data-spec="search">x</p></div><i data-spec="ready">x</i>',
  );
  await expect(mock.icon("ready")).toBeVisible();
  await expect(mock.icon("search")).toHaveCount(0);
  await mock.page.evaluate(() => (document.querySelector("#box")!.scrollTop = 999));
  await expect(mock.icon("search")).toBeVisible();
});

test("位置が近いアイコンは、重ならないようにずらす", async ({ mock }) => {
  const box = (i: number) => `<div data-spec="near${i}" style="width:200px;height:12px"></div>`;
  // 右上の角がほぼ同じ位置にある、入れ子の要素
  await mock.prepend(
    '<div data-spec="near1" style="width:200px"><div data-spec="near2"><p data-spec="near3" style="margin:0">x</p></div></div>',
  );
  await mock.prepend(`<div>${box(4)}${box(5)}</div>`); // 少しだけ重なる距離に並ぶ要素
  await expect(mock.icons).toHaveCount(10);
  const icons = await mock.icons.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()));
  for (const [i, a] of icons.entries()) {
    for (const b of icons.slice(i + 1)) {
      expect(Math.abs(a.left - b.left) >= 20 || Math.abs(a.top - b.top) >= 20).toBe(true);
    }
  }
});

test("重ならないアイコンは、要素の右上からずらさない", async ({ mock }) => {
  for (const key of ["logo", "user", "submit"]) {
    const target = (await mock.page.locator(`main [data-spec=${key}]`).boundingBox())!;
    const icon = (await mock.icon(key).boundingBox())!;
    expect(icon.x).toBeCloseTo(target.x + target.width - 10, 0);
    expect(icon.y).toBeCloseTo(target.y - 10, 0);
  }
});

test("サブフォルダの画面でも、共通の仕様を重ねて表示する", async ({ mock }) => {
  await mock.open("sub/page.html");
  await mock.icon("search").click();
  await expect(mock.popup("search")).toContainText("サブフォルダで上書きした説明。");
  await expect(mock.popup("search")).toContainText("50");
});

test("「仕様」で表示/非表示を切り替える", async ({ mock }) => {
  await mock.button("一覧").click();
  await mock.icon("logo").click();
  await mock.button("仕様").click();
  await expect(mock.icons).toHaveCount(0);
  await expect(mock.popups).toHaveCount(0);
  await expect(mock.list).toBeHidden();
  await expect(mock.button("全て開く")).toBeHidden();
  await mock.button("仕様").click();
  await expect(mock.icons).toHaveCount(5);
});

test("要素が多くても描画が遅くならない", async ({ mock }) => {
  await mock.prepend(Array.from({ length: 200 }, (_, i) => `<span data-spec="k${i}">x</span> `).join(""));
  // 平均ではなく中央値を使い、テストの並列実行による一時的な遅れの影響を避ける
  const median = await mock.page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        const times: number[] = [];
        const frame = (t: number) => {
          times.push(t);
          if (times.length <= 60) return requestAnimationFrame(frame);
          const gaps = times.slice(1).map((t, i) => t - times[i]!);
          resolve(gaps.sort((a, b) => a - b)[30]!);
        };
        requestAnimationFrame(frame);
      }),
  );
  expect(median).toBeLessThan(34); // 30fps
});

test("UTF-8以外のモックでも文字化けしない", async ({ mock }) => {
  await mock.open("shift_jis.html");
  await mock.icon("user").click();
  await expect(mock.popup("user")).toContainText("IDを入力する。");
});
