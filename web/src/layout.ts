export interface Point {
  left: number;
  top: number;
}

const MARGIN = 8;
const STEP = 32;
/** 説明の対象の要素に重なることを、説明同士の重なりに比べてどれだけ避けるか */
const TARGET_WEIGHT = 0.1;
/** ずらしたアイコン同士の間隔 */
const ICON_GAP = 2;
const ICON_STEP = 2;
/** アイコンをずらす距離の上限。これで足りなければ、重なったままにする */
const ICON_MAX_SHIFT = 120;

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

/**
 * アイコンを置く位置を決める。ほかのアイコン(taken)と重なる場合だけ、重ならない最も近い位置へずらす。
 * 対象の要素から離れて見えないよう、同じ距離なら左(要素の上辺に沿う向き)を優先する。
 */
export function findIconPlace(p: Point, size: number, taken: Point[]): Point {
  const overlaps = (q: Point, gap: number) =>
    taken.some((t) => Math.abs(t.left - q.left) < size + gap && Math.abs(t.top - q.top) < size + gap);
  if (!overlaps(p, 0)) return p;

  const maxLeft = window.innerWidth - size;
  const maxTop = window.innerHeight - size;
  for (let d = ICON_STEP; d <= ICON_MAX_SHIFT; d += ICON_STEP) {
    for (const [x, y] of [[-d, 0], [0, d], [d, 0], [0, -d]] as const) {
      const q = { left: p.left + x, top: p.top + y };
      if (q.left < 0 || q.top < 0 || q.left > maxLeft || q.top > maxTop) continue;
      if (!overlaps(q, ICON_GAP)) return q;
    }
  }
  return p;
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
