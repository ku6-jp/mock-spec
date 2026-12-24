import { execFileSync } from "node:child_process";
import { cpSync, rmSync } from "node:fs";
import { join } from "node:path";

export const ROOT = join(__dirname, "../..");
export const SITE = join(__dirname, "../.test-site");

/** テスト用の画面とサンプルを、現在のソースからビルドしたCLIで変換する。 */
export default function setup(): void {
  rmSync(SITE, { recursive: true, force: true });
  cpSync(join(__dirname, "fixtures"), SITE, { recursive: true });
  build(join(SITE, "specs"), join(SITE, "spec"));
  build(join(ROOT, "examples/login/specs"), join(SITE, "example"));
}

function build(specs: string, out: string): void {
  const manifest = join(ROOT, "cli/Cargo.toml");
  execFileSync("cargo", ["run", "--quiet", "--manifest-path", manifest, "--", "build", specs, "--out", out], {
    stdio: "inherit",
  });
}
