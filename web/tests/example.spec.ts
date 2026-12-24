import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { ROOT, SITE } from "./setup";

test("サンプルの変換結果が最新である", () => {
  const read = (dir: string) =>
    Object.fromEntries(readdirSync(dir).map((name) => [name, readFileSync(join(dir, name), "utf8")]));
  const committed = read(join(ROOT, "examples/login/mock/spec"));
  const built = read(join(SITE, "example"));
  expect(Object.keys(committed)).toEqual(Object.keys(built));
  for (const name of Object.keys(built)) {
    expect(committed[name] === built[name], `${name} が古いので、サンプルを変換し直してください`).toBe(true);
  }
});
