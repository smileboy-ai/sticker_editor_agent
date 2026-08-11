import { ObjType, PathPoint } from '../model/schema';
import { autoSmoothPath, makeCornerPoint, normalizePath } from './pathEdit';

export function encodePath(points: PathPoint[]): string {
  return JSON.stringify(normalizePath(points));
}

export function decodePath(value: unknown): PathPoint[] | null {
  if (Array.isArray(value)) return normalizePath(value as PathPoint[]);
  if (typeof value !== 'string') return null;
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? normalizePath(parsed as PathPoint[]) : null;
  } catch {
    return null;
  }
}

export function isPathJson(value: unknown): boolean {
  if (typeof value !== 'string' || !value.startsWith('[')) return false;
  return !!decodePath(value);
}

/** 椭圆采样为闭合路径（局部 0..1 坐标） */
export function ellipseToPath(segments = 16): PathPoint[] {
  const n = Math.max(8, segments);
  const pts: PathPoint[] = [];
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2 - Math.PI / 2;
    pts.push({
      x: 0.5 + Math.cos(a0) * 0.48,
      y: 0.5 + Math.sin(a0) * 0.48,
    });
  }
  return autoSmoothPath(pts);
}

export function rectToPath(): PathPoint[] {
  return [
    { x: 0.08, y: 0.08 },
    { x: 0.92, y: 0.08 },
    { x: 0.92, y: 0.92 },
    { x: 0.08, y: 0.92 },
  ];
}

export function triangleToPath(): PathPoint[] {
  return [
    { x: 0.5, y: 0.06 },
    { x: 0.94, y: 0.92 },
    { x: 0.06, y: 0.92 },
  ];
}

export function diamondToPath(): PathPoint[] {
  return [
    { x: 0.5, y: 0.04 },
    { x: 0.96, y: 0.5 },
    { x: 0.5, y: 0.96 },
    { x: 0.04, y: 0.5 },
  ];
}

export function starToPath(points = 5): PathPoint[] {
  const n = Math.max(3, points);
  const pts: PathPoint[] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? 0.48 : 0.2;
    pts.push({
      x: 0.5 + Math.cos(a) * r,
      y: 0.5 + Math.sin(a) * r,
    });
  }
  return pts;
}

export function heartToPath(): PathPoint[] {
  const pts: PathPoint[] = [];
  const n = 16;
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const hx = 16 * Math.sin(t) ** 3;
    const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    pts.push({
      x: 0.5 + hx / 36,
      y: 0.52 + hy / 36,
    });
  }
  return autoSmoothPath(pts);
}

/** 月牙 / 眯眼常用轮廓 */
export function crescentToPath(): PathPoint[] {
  return autoSmoothPath([
    { x: 0.18, y: 0.5 },
    { x: 0.35, y: 0.18 },
    { x: 0.62, y: 0.1 },
    { x: 0.88, y: 0.32 },
    { x: 0.9, y: 0.5 },
    { x: 0.88, y: 0.68 },
    { x: 0.62, y: 0.9 },
    { x: 0.35, y: 0.82 },
    { x: 0.28, y: 0.5 },
  ]);
}

/** 圆角胶囊 */
export function pillToPath(segments = 12): PathPoint[] {
  const pts: PathPoint[] = [];
  const n = Math.max(6, Math.floor(segments / 2));
  for (let i = 0; i <= n; i++) {
    const a = -Math.PI / 2 + (i / n) * Math.PI;
    pts.push({ x: 0.72 + Math.cos(a) * 0.22, y: 0.5 + Math.sin(a) * 0.4 });
  }
  for (let i = 0; i <= n; i++) {
    const a = Math.PI / 2 + (i / n) * Math.PI;
    pts.push({ x: 0.28 + Math.cos(a) * 0.22, y: 0.5 + Math.sin(a) * 0.4 });
  }
  return autoSmoothPath(pts);
}

/** 上凸半圆，底边平——闭眼 / 眼睑常用 */
export function semicircleToPath(segments = 14): PathPoint[] {
  const pts: PathPoint[] = [];
  for (let i = 0; i <= segments; i++) {
    const a = Math.PI + (i / segments) * Math.PI;
    pts.push({ x: 0.5 + Math.cos(a) * 0.48, y: 0.9 + Math.sin(a) * 0.8 });
  }
  return autoSmoothPath(pts);
}

/** 细弧带（两条同心弧闭合）——眉毛 / 嘴 */
export function arcToPath(segments = 12): PathPoint[] {
  const outer: PathPoint[] = [];
  const inner: PathPoint[] = [];
  for (let i = 0; i <= segments; i++) {
    const a = Math.PI + (i / segments) * Math.PI;
    outer.push({ x: 0.5 + Math.cos(a) * 0.46, y: 0.74 + Math.sin(a) * 0.52 });
  }
  for (let i = segments; i >= 0; i--) {
    const a = Math.PI + (i / segments) * Math.PI;
    inner.push({ x: 0.5 + Math.cos(a) * 0.33, y: 0.74 + Math.sin(a) * 0.34 });
  }
  return autoSmoothPath([...outer, ...inner]);
}

export function trapezoidToPath(): PathPoint[] {
  return [
    { x: 0.28, y: 0.08 },
    { x: 0.72, y: 0.08 },
    { x: 0.96, y: 0.92 },
    { x: 0.04, y: 0.92 },
  ];
}

export function hexagonToPath(): PathPoint[] {
  const pts: PathPoint[] = [];
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + (i / 6) * Math.PI * 2;
    pts.push({ x: 0.5 + Math.cos(a) * 0.47, y: 0.5 + Math.sin(a) * 0.47 });
  }
  return pts;
}

/** 十字 / 叉眼 */
export function crossToPath(): PathPoint[] {
  const a = 0.34;
  const b = 0.66;
  return [
    { x: a, y: 0.04 },
    { x: b, y: 0.04 },
    { x: b, y: a },
    { x: 0.96, y: a },
    { x: 0.96, y: b },
    { x: b, y: b },
    { x: b, y: 0.96 },
    { x: a, y: 0.96 },
    { x: a, y: b },
    { x: 0.04, y: b },
    { x: 0.04, y: a },
    { x: a, y: a },
  ];
}

export function boltToPath(): PathPoint[] {
  return [
    { x: 0.58, y: 0.03 },
    { x: 0.18, y: 0.56 },
    { x: 0.44, y: 0.56 },
    { x: 0.34, y: 0.97 },
    { x: 0.82, y: 0.4 },
    { x: 0.54, y: 0.4 },
  ];
}

/** 泪滴 / 汗珠：顶部保持尖角，其余平滑 */
export function teardropToPath(): PathPoint[] {
  const smooth = autoSmoothPath([
    { x: 0.5, y: 0.03 },
    { x: 0.79, y: 0.46 },
    { x: 0.73, y: 0.81 },
    { x: 0.5, y: 0.96 },
    { x: 0.27, y: 0.81 },
    { x: 0.21, y: 0.46 },
  ]);
  return makeCornerPoint(smooth, 0);
}

/** 波浪带——说话 / 波浪嘴 */
export function waveToPath(segments = 14): PathPoint[] {
  const top: PathPoint[] = [];
  const bottom: PathPoint[] = [];
  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    top.push({ x: 0.04 + u * 0.92, y: 0.4 + Math.sin(u * Math.PI * 2) * 0.17 });
  }
  for (let i = segments; i >= 0; i--) {
    const u = i / segments;
    bottom.push({ x: 0.04 + u * 0.92, y: 0.62 + Math.sin(u * Math.PI * 2) * 0.17 });
  }
  return autoSmoothPath([...top, ...bottom]);
}

/** 星爆 / 惊讶：比 star 更多更尖的角 */
export function burstToPath(points = 8): PathPoint[] {
  const n = Math.max(4, points);
  const pts: PathPoint[] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? 0.49 : 0.17;
    pts.push({ x: 0.5 + Math.cos(a) * r, y: 0.5 + Math.sin(a) * r });
  }
  return pts;
}

export function freePathPreset(): PathPoint[] {
  return autoSmoothPath([
    { x: 0.15, y: 0.5 },
    { x: 0.5, y: 0.12 },
    { x: 0.85, y: 0.5 },
    { x: 0.5, y: 0.88 },
  ]);
}

export interface ShapeDef {
  type: ObjType;
  label: string;
  icon: string;
  toPath: () => PathPoint[];
}

/**
 * Single source of truth for shapes: the palette, the type labels/icons, and
 * both path generation and default rendering all derive from this list.
 */
export const SHAPE_PRESETS: ShapeDef[] = [
  { type: 'ellipse', label: '椭圆', icon: '○', toPath: () => ellipseToPath(16) },
  { type: 'rect', label: '矩形', icon: '▢', toPath: rectToPath },
  { type: 'pill', label: '胶囊', icon: '⬭', toPath: () => pillToPath(12) },
  { type: 'semicircle', label: '半圆', icon: '◗', toPath: () => semicircleToPath() },
  { type: 'arc', label: '弧形', icon: '⌒', toPath: () => arcToPath() },
  { type: 'crescent', label: '月牙', icon: '☾', toPath: crescentToPath },
  { type: 'triangle', label: '三角', icon: '△', toPath: triangleToPath },
  { type: 'trapezoid', label: '梯形', icon: '⏢', toPath: trapezoidToPath },
  { type: 'diamond', label: '菱形', icon: '◇', toPath: diamondToPath },
  { type: 'hexagon', label: '六边形', icon: '⬡', toPath: hexagonToPath },
  { type: 'star', label: '星形', icon: '★', toPath: () => starToPath(5) },
  { type: 'burst', label: '星爆', icon: '✳', toPath: () => burstToPath(8) },
  { type: 'heart', label: '爱心', icon: '♥', toPath: heartToPath },
  { type: 'teardrop', label: '泪滴', icon: '💧', toPath: teardropToPath },
  { type: 'cross', label: '十字', icon: '✚', toPath: crossToPath },
  { type: 'bolt', label: '闪电', icon: '⚡', toPath: boltToPath },
  { type: 'wave', label: '波浪', icon: '〜', toPath: () => waveToPath() },
  { type: 'path', label: '自由', icon: '✎', toPath: freePathPreset },
];

const BY_TYPE = new Map(SHAPE_PRESETS.map((s) => [s.type, s]));

export function getShapeDef(type: ObjType): ShapeDef | undefined {
  return BY_TYPE.get(type);
}

/** 按图形类型生成可形变路径 */
export function shapeToPath(type: ObjType): PathPoint[] {
  return (BY_TYPE.get(type) ?? BY_TYPE.get('path')!).toPath();
}

/** 把路径统一到 count 个点，便于形变插值 */
export function resamplePath(points: PathPoint[], count: number): PathPoint[] {
  const src = normalizePath(points);
  if (!src.length) return ellipseToPath(count);
  if (src.length === count) return src.map((p) => ({ ...p }));
  const out: PathPoint[] = [];
  for (let i = 0; i < count; i++) {
    const t = (i / count) * src.length;
    const i0 = Math.floor(t) % src.length;
    const i1 = (i0 + 1) % src.length;
    const u = t - Math.floor(t);
    const a = src[i0];
    const b = src[i1];
    const mix = (va: number | undefined, vb: number | undefined, fa: number, fb: number) => {
      const xa = va ?? fa;
      const xb = vb ?? fb;
      return xa + (xb - xa) * u;
    };
    out.push({
      x: a.x + (b.x - a.x) * u,
      y: a.y + (b.y - a.y) * u,
      ix: a.ix != null || b.ix != null ? mix(a.ix, b.ix, a.x, b.x) : undefined,
      iy: a.iy != null || b.iy != null ? mix(a.iy, b.iy, a.y, b.y) : undefined,
      ox: a.ox != null || b.ox != null ? mix(a.ox, b.ox, a.x, b.x) : undefined,
      oy: a.oy != null || b.oy != null ? mix(a.oy, b.oy, a.y, b.y) : undefined,
      smooth: u < 0.5 ? a.smooth : b.smooth,
    });
  }
  return out;
}

export function matchPathPair(a: PathPoint[], b: PathPoint[]): [PathPoint[], PathPoint[]] {
  const n = Math.max(a.length, b.length, 8);
  return [resamplePath(a, n), resamplePath(b, n)];
}

export function lerpPath(a: PathPoint[], b: PathPoint[], t: number): PathPoint[] {
  const [pa, pb] = matchPathPair(a, b);
  return pa.map((p, i) => {
    const q = pb[i];
    const mix = (va: number | undefined, vb: number | undefined, fa: number, fb: number) => {
      const xa = va ?? fa;
      const xb = vb ?? fb;
      return xa + (xb - xa) * t;
    };
    return {
      x: p.x + (q.x - p.x) * t,
      y: p.y + (q.y - p.y) * t,
      ix: p.ix != null || q.ix != null ? mix(p.ix, q.ix, p.x, q.x) : undefined,
      iy: p.iy != null || q.iy != null ? mix(p.iy, q.iy, p.y, q.y) : undefined,
      ox: p.ox != null || q.ox != null ? mix(p.ox, q.ox, p.x, q.x) : undefined,
      oy: p.oy != null || q.oy != null ? mix(p.oy, q.oy, p.y, q.y) : undefined,
      smooth: t < 0.5 ? p.smooth : q.smooth,
    };
  });
}

/** 不规则 blob，用于形变示例终点 */
export function blobPath(seed = 1): PathPoint[] {
  const n = 16;
  const pts: PathPoint[] = [];
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2 - Math.PI / 2;
    const wobble = 0.28 + 0.18 * Math.sin(a0 * 3 + seed) + 0.08 * Math.cos(a0 * 5 - seed);
    pts.push({
      x: 0.5 + Math.cos(a0) * wobble,
      y: 0.5 + Math.sin(a0) * wobble,
    });
  }
  return autoSmoothPath(pts);
}

