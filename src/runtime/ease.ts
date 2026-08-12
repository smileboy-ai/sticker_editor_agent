import { EaseCurve, parseBezier } from '../model/schema';

/** Solve the cubic bezier for y at a given x (Newton, bisection fallback). */
export function bezierEase(x: number, x1: number, y1: number, x2: number, y2: number): number {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sampleX = (u: number) => ((ax * u + bx) * u + cx) * u;
  const sampleY = (u: number) => ((ay * u + by) * u + cy) * u;
  const slopeX = (u: number) => (3 * ax * u + 2 * bx) * u + cx;

  let u = x;
  for (let i = 0; i < 8; i++) {
    const dx = sampleX(u) - x;
    if (Math.abs(dx) < 1e-6) return sampleY(u);
    const d = slopeX(u);
    if (Math.abs(d) < 1e-6) break;
    u -= dx / d;
  }

  let lo = 0;
  let hi = 1;
  u = x;
  for (let i = 0; i < 24 && hi - lo > 1e-7; i++) {
    const sx = sampleX(u);
    if (Math.abs(sx - x) < 1e-6) break;
    if (sx < x) lo = u;
    else hi = u;
    u = (lo + hi) / 2;
  }
  return sampleY(u);
}

export function ease(t: number, curve: EaseCurve): number {
  const x = Math.min(1, Math.max(0, t));
  switch (curve) {
    case 'easeIn':
      return x * x;
    case 'easeOut':
      return 1 - (1 - x) * (1 - x);
    case 'easeInOut':
      return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
    case 'linear':
      return x;
    default: {
      const b = parseBezier(curve);
      return b ? bezierEase(x, b[0], b[1], b[2], b[3]) : x;
    }
  }
}
