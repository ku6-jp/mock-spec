/** 要素が表示されているか。画面外にあるだけの要素も、表示されているとみなす。 */
export function isRendered(el: Element): boolean {
  if (!el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return false;
  const { width, height } = el.getBoundingClientRect();
  return width > 0 && height > 0;
}

/** 要素のうち、実際に見えている範囲を返す。見えていなければ null。 */
export function visibleRect(el: Element, overlay: Element): DOMRect | null {
  if (!isRendered(el)) return null;

  let { left, top, right, bottom } = el.getBoundingClientRect();
  const clip = (l: number, t: number, r: number, b: number) => {
    left = Math.max(left, l);
    top = Math.max(top, t);
    right = Math.min(right, r);
    bottom = Math.min(bottom, b);
  };
  clip(0, 0, window.innerWidth, window.innerHeight);

  // スクロール領域の外に出ている部分を除く
  for (let node: Element = el; getComputedStyle(node).position !== "fixed"; ) {
    const parent = node.parentElement;
    if (!parent || parent === document.body || parent === document.documentElement) break;
    if (getComputedStyle(parent).overflow !== "visible") {
      const p = parent.getBoundingClientRect();
      clip(p.left, p.top, p.right, p.bottom);
    }
    node = parent;
  }
  if (right <= left || bottom <= top) return null;

  const visible = new DOMRect(left, top, right - left, bottom - top);
  return isCovered(el, visible, overlay) ? null : visible;
}

/**
 * モーダルや固定ヘッダーの裏に隠れているか。
 * 通常の要素同士の重なりで誤って隠さないよう、position: fixed の要素だけを遮蔽物とみなす。
 */
function isCovered(el: Element, rect: DOMRect, overlay: Element): boolean {
  const hit = document
    .elementsFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)
    .find((e) => e !== overlay);
  for (let node = hit ?? null; node; node = node.parentElement) {
    if (node.contains(el) || el.contains(node)) return false;
    if (getComputedStyle(node).position === "fixed") return true;
  }
  return false;
}
