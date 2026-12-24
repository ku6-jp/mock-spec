import { Overlay } from "./overlay";

const spec = window.__MOCK_SPEC__;
if (spec) new Overlay(spec).start();
else console.error("mock-spec: 仕様データがありません。画面ごとのJavaScript(例: spec/login.js)を読み込んでください。");
