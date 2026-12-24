use std::path::Path;

fn main() {
    let library = "../web/dist/mock-spec.js";
    println!("cargo::rerun-if-changed={library}");
    if !Path::new(library).exists() {
        println!(
            "cargo::error={library} がありません。先に web/ で `npm ci && npm run build` を実行してください"
        );
    }
}
