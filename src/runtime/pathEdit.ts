import { PathPoint } from '../model/schema';

const clamp = (v: number, a = -0.35, b = 1.35) => Math.max(a, Math.min(b, v));

function hasCubic(p: PathPoint) {
  return (p.ix != null && p.iy != null) || (p.ox != null && p.oy != null);
}

/** 把旧版 cx/cy 二次控制点升级为 Figma 式 cubic in/out 手柄 */
export function normalizePath(points: PathPoint[]): PathPoint[] {
  if (!points.length) return [];
  const pts = points.map((p) => ({ ...p }));
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    if (hasCubic(p)) {
      if (p.ix != null && p.iy != null && p.ox != null && p.oy != null && p.smooth == null) {
        // 大致共线则视为平滑
        const vx1 = p.x - p.ix;
        const vy1 = p.y - p.iy;
        const vx2 = p.ox - p.x;
        const vy2 = p.oy - p.y;
        const cross = Math.abs(vx1 * vy2 - vy1 * vx2);
        p.smooth = cross < 0.002;
      }
      continue;
    }
    if (p.cx == null || p.cy == null) continue;
    // 二次控制点属于「到达本点」的那段：转成 prev.out + this.in
    const prev = pts[(i - 1 + n) % n];
    const c = { x: p.cx, y: p.cy };
    prev.ox = prev.x + ((c.x - prev.x) * 2) / 3;
    prev.oy = prev.y + ((c.y - prev.y) * 2) / 3;
    p.ix = p.x + ((c.x - p.x) * 2) / 3;
    p.iy = p.y + ((c.y - p.y) * 2) / 3;
    prev.smooth = true;
    p.smooth = true;
    delete p.cx;
    delete p.cy;
  }
  return pts;
}

export function pointHasHandles(p: PathPoint) {
  return (p.ix != null && p.iy != null) || (p.ox != null && p.oy != null);
}

/** 为角点生成默认平滑手柄（沿相邻点方向） */
export function makeSmoothHandles(points: PathPoint[], index: number): PathPoint[] {
  const pts = normalizePath(points);
  const n = pts.length;
  if (n < 2) return pts;
  const i = ((index % n) + n) % n;
  const prev = pts[(i - 1 + n) % n];
  const cur = pts[i];
  const next = pts[(i + 1) % n];
  const tx = next.x - prev.x;
  const ty = next.y - prev.y;
  const len = Math.hypot(tx, ty) || 1;
  const distIn = Math.hypot(cur.x - prev.x, cur.y - prev.y) * 0.33;
  const distOut = Math.hypot(next.x - cur.x, next.y - cur.y) * 0.33;
  cur.ix = clamp(cur.x - (tx / len) * distIn);
  cur.iy = clamp(cur.y - (ty / len) * distIn);
  cur.ox = clamp(cur.x + (tx / len) * distOut);
  cur.oy = clamp(cur.y + (ty / len) * distOut);
  cur.smooth = true;
  delete cur.cx;
  delete cur.cy;
  return pts;
}

/** 去掉手柄 → 直角拐点 */
export function makeCornerPoint(points: PathPoint[], index: number): PathPoint[] {
  const pts = normalizePath(points);
  const p = pts[((index % pts.length) + pts.length) % pts.length];
  delete p.ix;
  delete p.iy;
  delete p.ox;
  delete p.oy;
  delete p.cx;
  delete p.cy;
  p.smooth = false;
  return pts;
}

export function togglePointSmooth(points: PathPoint[], index: number): PathPoint[] {
  const pts = normalizePath(points);
  const p = pts[((index % pts.length) + pts.length) % pts.length];
  if (pointHasHandles(p)) return makeCornerPoint(pts, index);
  return makeSmoothHandles(pts, index);
}

export function moveAnchor(points: PathPoint[], index: number, nx: number, ny: number): PathPoint[] {
  const pts = normalizePath(points);
  const p = pts[index];
  if (!p) return pts;
  const dx = nx - p.x;
  const dy = ny - p.y;
  p.x = clamp(nx);
  p.y = clamp(ny);
  if (p.ix != null) p.ix = clamp(p.ix + dx);
  if (p.iy != null) p.iy = clamp(p.iy + dy);
  if (p.ox != null) p.ox = clamp(p.ox + dx);
  if (p.oy != null) p.oy = clamp(p.oy + dy);
  return pts;
}

export function moveHandle(
  points: PathPoint[],
  index: number,
  which: 'in' | 'out',
  nx: number,
  ny: number,
  /** true = Alt：两侧镜像联动；false = 默认只动当前柄 */
  mirror: boolean,
): PathPoint[] {
  const pts = normalizePath(points);
  const p = pts[index];
  if (!p) return pts;
  if (which === 'out') {
    p.ox = clamp(nx);
    p.oy = clamp(ny);
    if (mirror) {
      p.smooth = true;
      p.ix = clamp(p.x - (p.ox - p.x));
      p.iy = clamp(p.y - (p.oy - p.y));
    } else {
      p.smooth = false;
    }
  } else {
    p.ix = clamp(nx);
    p.iy = clamp(ny);
    if (mirror) {
      p.smooth = true;
      p.ox = clamp(p.x - (p.ix - p.x));
      p.oy = clamp(p.y - (p.iy - p.y));
    } else {
      p.smooth = false;
    }
  }
  return pts;
}

/** 给整条折线批量加平滑手柄（曲线预设用） */
export function autoSmoothPath(points: PathPoint[]): PathPoint[] {
  let pts = normalizePath(points);
  for (let i = 0; i < pts.length; i++) {
    if (!pointHasHandles(pts[i])) pts = makeSmoothHandles(pts, i);
  }
  return pts;
}
