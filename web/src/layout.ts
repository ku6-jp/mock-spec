export interface Point {
  left: number;
  top: number;
}

const MARGIN = 8;
const STEP = 32;
/** 説明の対象の要素に重なることを、説明同士の重なりに比べてどれだけ避けるか */
const TARGET_WEIGHT = 0.1;

/**
 * 説明を置く位置を決める。画面内で、アイコンに近く、
 * 開いている説明やアイコン(obstacles)と、説明の対象の要素(targets)になるべく重ならない位置を選ぶ。
 */
export function findPlace(
  icon: DOMRect,
  width: number,
  height: number,
  obstacles: DOMRect[],
  targets: DOMRect[],
): Point {
  const maxLeft = Math.max(MARGIN, window.innerWidth - width - MARGIN);
  const maxTop = Math.max(MARGIN, window.innerHeight - height - MARGIN);

  let best: Point = { left: MARGIN, top: MARGIN };
  let bestScore = Infinity;
  const consider = (left: number, top: number) => {
    const p = { left: clamp(left, MARGIN, maxLeft), top: clamp(top, MARGIN, maxTop) };
    let score = distance(icon, p, width, height);
    for (const o of obstacles) {
      if (score >= bestScore) return;
      score += overlap(o, p, width, height);
    }
    for (const t of targets) score += overlap(t, p, width, height) * TARGET_WEIGHT;
    if (score < bestScore) [best, bestScore] = [p, score];
  };

  // 重なりがなければ、アイコンの右隣か左隣に置く
  consider(icon.right + MARGIN, icon.top);
  consider(icon.left - MARGIN - width, icon.top);
  for (let top = MARGIN; top < maxTop + STEP; top += STEP) {
    for (let left = MARGIN; left < maxLeft + STEP; left += STEP) consider(left, top);
  }
  return best;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(value, max));
}

function distance(icon: DOMRect, p: Point, width: number, height: number): number {
  const x = icon.left + icon.width / 2;
  const y = icon.top + icon.height / 2;
  return Math.hypot(x - clamp(x, p.left, p.left + width), y - clamp(y, p.top, p.top + height));
}

function overlap(o: DOMRect, p: Point, width: number, height: number): number {
  const w = Math.min(o.right, p.left + width) - Math.max(o.left, p.left);
  const h = Math.min(o.bottom, p.top + height) - Math.max(o.top, p.top);
  return w > 0 && h > 0 ? w * h : 0;
}
