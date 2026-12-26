/** スクロールの端とみなす、端からの距離 */
const NEAR = 80;

export type Edge = "top" | "bottom" | null;

/** スクロール位置が、上端付近か下端付近か。スクロールできない場合や、途中にある場合は null。 */
export function scrollEdge(el: Element): Edge {
  const max = el.scrollHeight - el.clientHeight;
  if (max <= 0) return null;
  const near = Math.min(NEAR, max / 3); // スクロールできる量が少なくても、両端を区別する
  if (el.scrollTop >= max - near) return "bottom";
  return el.scrollTop <= near ? "top" : null;
}

/** 画面の主要な部分をスクロールする要素か。小さな表などのスクロールと区別する。 */
export function isMainScroller(el: Element): boolean {
  return (
    el === document.scrollingElement ||
    (el.clientWidth >= window.innerWidth / 2 && el.clientHeight >= window.innerHeight / 2)
  );
}
