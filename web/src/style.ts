export const css = `
:host {
  all: initial !important;
  display: block !important;
  position: fixed !important;
  inset: 0 !important;
  width: 100vw !important;
  height: 100vh !important;
  overflow: visible !important;
  background: transparent !important;
  pointer-events: none !important;
  z-index: 2147483647 !important;
}
* { box-sizing: border-box; }
[hidden] { display: none !important; }
.layer { font: 14px/1.6 system-ui, sans-serif; color: #1f2937; }
button { font: inherit; cursor: pointer; pointer-events: auto; }
button:focus-visible { outline: 2px solid #1d4ed8; outline-offset: 2px; }

.icon {
  position: fixed; z-index: 1; width: 20px; height: 20px; padding: 0;
  border: 2px solid #fff; border-radius: 50%;
  background: #2563eb; color: #fff;
  font-size: 12px; font-weight: 700; line-height: 1;
  box-shadow: 0 1px 4px rgb(0 0 0 / .4);
}
.icon.missing { background: #b45309; }

.highlight {
  position: fixed; border: 2px solid #2563eb; border-radius: 4px;
  background: rgb(37 99 235 / .1);
}

.highlight.selected { border: 3px solid #c2410c; background: rgb(194 65 12 / .12); }

.popup {
  position: fixed; z-index: 2; width: max-content; max-width: min(360px, calc(100vw - 16px));
  max-height: min(480px, calc(100vh - 16px)); overflow: auto;
  padding: 12px 16px; border: 1px solid #d1d5db; border-radius: 8px;
  background: #fff; box-shadow: 0 8px 24px rgb(0 0 0 / .25);
  pointer-events: auto; user-select: text; overflow-wrap: anywhere;
}
.popup.front { z-index: 3; }
.line { position: fixed; height: 0; border-top: 2px dashed #2563eb; transform-origin: 0 0; }
header { display: flex; align-items: center; gap: 8px; }
.close { border: 0; background: none; color: #4b5563; font-size: 18px; line-height: 1.4; }
.popup .key { flex: 1; }
.key { color: #4b5563; font: 12px/1.6 ui-monospace, monospace; }
dl { display: grid; grid-template-columns: auto 1fr; gap: 4px 12px; margin: 8px 0 0; padding-top: 8px; border-top: 1px solid #e5e7eb; }
dl + .description { margin-top: 8px; border-top: 1px solid #e5e7eb; }
dt { color: #4b5563; }
dd { margin: 0; white-space: pre-wrap; }
.description table { border-collapse: collapse; }
.description th, .description td { padding: 2px 8px; border: 1px solid #d1d5db; }
.description code { font-family: ui-monospace, monospace; background: #f3f4f6; }

.list {
  position: fixed; z-index: 4; left: 0; right: 0; bottom: 0; height: 45vh;
  display: flex; flex-direction: column;
  border-top: 1px solid #9ca3af; background: #fff;
  box-shadow: 0 0 16px rgb(0 0 0 / .25); pointer-events: auto; user-select: text;
}
.list.top { top: 0; bottom: auto; border-top: 0; border-bottom: 1px solid #9ca3af; }
.list > header { padding: 8px 16px; border-bottom: 1px solid #e5e7eb; }
.list .move { padding: 2px 10px; border: 1px solid #d1d5db; border-radius: 6px; background: #fff; color: #1d4ed8; }
.list h2 { flex: 1; margin: 0; font-size: 16px; }
.list .body { flex: 1; overflow: auto; overscroll-behavior: contain; padding: 0 16px 16px; }
.specs { width: 100%; margin-top: 12px; border-collapse: separate; border-spacing: 0; border-left: 1px solid #d1d5db; }
.specs > * > tr > * { padding: 6px 10px; border: solid #d1d5db; border-width: 0 1px 1px 0; text-align: left; vertical-align: top; }
.specs > thead th { position: sticky; top: 0; border-top-width: 1px; background: #f3f4f6; white-space: nowrap; }
.specs > tbody > tr { cursor: pointer; }
.specs > tbody > tr:hover { background: #f9fafb; }
.specs > tbody > tr[aria-selected="true"] { background: #ffedd5; }
.specs .key { padding: 0; border: 0; background: none; color: #1d4ed8; white-space: nowrap; }
.specs .status { color: #92400e; white-space: nowrap; }
.specs .description { min-width: 240px; }
.specs .value { min-width: 72px; white-space: pre-wrap; }
.specs .description > :first-child { margin-top: 0; }
.specs .description > :last-child { margin-bottom: 0; }

.toolbar { position: fixed; z-index: 5; right: 12px; bottom: 12px; display: flex; gap: 8px; }
.toolbar button {
  padding: 4px 12px; border: 1px solid #1d4ed8; border-radius: 999px;
  background: #fff; color: #1d4ed8; box-shadow: 0 1px 4px rgb(0 0 0 / .4);
}
.toolbar [aria-pressed="true"] { background: #2563eb; color: #fff; }
@media print { .layer { display: none; } }
`;
