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

/**
 * 将路径锚点（及手柄）等比映射到铺满 0..1 包围盒，
 * 避免转成路径后视觉上比原生图形更小，而 frame 尺寸不变。
 */
export function fitPathToUnitBox(points: PathPoint[]): PathPoint[] {
  const pts = normalizePath(points);
  if (!pts.length) return pts;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  }
  const bw = Math.max(1e-6, maxX - minX);
  const bh = Math.max(1e-6, maxY - minY);
  const mapX = (v: number) => (v - minX) / bw;
  const mapY = (v: number) => (v - minY) / bh;
  return pts.map((p) => ({
    ...p,
    x: mapX(p.x),
    y: mapY(p.y),
    ix: p.ix != null ? mapX(p.ix) : undefined,
    iy: p.iy != null ? mapY(p.iy) : undefined,
    ox: p.ox != null ? mapX(p.ox) : undefined,
    oy: p.oy != null ? mapY(p.oy) : undefined,
    cx: p.cx != null ? mapX(p.cx) : undefined,
    cy: p.cy != null ? mapY(p.cy) : undefined,
  }));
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

function regularPolygon(sides: number, startAngle = -Math.PI / 2): PathPoint[] {
  const n = Math.max(3, sides);
  const pts: PathPoint[] = [];
  for (let i = 0; i < n; i++) {
    const a = startAngle + (i / n) * Math.PI * 2;
    pts.push({ x: 0.5 + Math.cos(a) * 0.48, y: 0.5 + Math.sin(a) * 0.48 });
  }
  return fitPathToUnitBox(pts);
}

export function pentagonToPath(): PathPoint[] {
  return regularPolygon(5);
}

export function parallelogramToPath(): PathPoint[] {
  return fitPathToUnitBox([
    { x: 0.22, y: 0 },
    { x: 1, y: 0 },
    { x: 0.78, y: 1 },
    { x: 0, y: 1 },
  ]);
}

/** 右箭头（实心） */
export function arrowToPath(): PathPoint[] {
  return fitPathToUnitBox([
    { x: 0, y: 0.28 },
    { x: 0.55, y: 0.28 },
    { x: 0.55, y: 0.05 },
    { x: 1, y: 0.5 },
    { x: 0.55, y: 0.95 },
    { x: 0.55, y: 0.72 },
    { x: 0, y: 0.72 },
  ]);
}

/** —— 线条类（开放路径 + 描边）—— */

export function lineToPath(): PathPoint[] {
  return [
    { x: 0.05, y: 0.5 },
    { x: 0.95, y: 0.5 },
  ];
}

/** 带箭头的直线 */
export function arrowLineToPath(): PathPoint[] {
  return [
    { x: 0.05, y: 0.5 },
    { x: 0.72, y: 0.5 },
    { x: 0.62, y: 0.28 },
    { x: 0.95, y: 0.5 },
    { x: 0.62, y: 0.72 },
    { x: 0.72, y: 0.5 },
  ];
}

export function zigzagToPath(peaks = 4): PathPoint[] {
  const n = Math.max(2, peaks);
  const pts: PathPoint[] = [];
  for (let i = 0; i <= n; i++) {
    pts.push({ x: 0.05 + (0.9 * i) / n, y: i % 2 === 0 ? 0.75 : 0.25 });
  }
  return pts;
}

/**
 * 线条类物体：开放路径 + 描边渲染。
 * 只含新引入的三种；`wave`/`arc` 在本仓库早已作为填充图形存在，
 * 归类到这里会改变既有工程的观感。
 */
export function isStrokeType(type: ObjType): boolean {
  return type === 'line' || type === 'arrowLine' || type === 'zigzag';
}

export function objectPathClosed(obj: { type: ObjType; closed?: boolean }): boolean {
  if (obj.closed != null) return obj.closed;
  return !isStrokeType(obj.type);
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
  { type: 'pentagon', label: '五边', icon: '⬠', toPath: pentagonToPath },
  { type: 'parallelogram', label: '平行四边', icon: '▱', toPath: parallelogramToPath },
  { type: 'arrow', label: '箭头', icon: '➤', toPath: arrowToPath },
  { type: 'path', label: '自由', icon: '✎', toPath: freePathPreset },
];

/** 线条类调色板；与 SHAPE_PRESETS 共用一套查找表 */
export const LINE_PRESETS: ShapeDef[] = [
  { type: 'line', label: '直线', icon: '─', toPath: lineToPath },
  { type: 'arrowLine', label: '箭头线', icon: '→', toPath: arrowLineToPath },
  { type: 'zigzag', label: '折线', icon: '⋀', toPath: () => zigzagToPath() },
];

export const ALL_SHAPE_DEFS: ShapeDef[] = [...SHAPE_PRESETS, ...LINE_PRESETS];

const BY_TYPE = new Map(ALL_SHAPE_DEFS.map((s) => [s.type, s]));

export function getShapeDef(type: ObjType): ShapeDef | undefined {
  return BY_TYPE.get(type);
}

/** 按图形类型生成可形变路径 */
export function shapeToPath(type: ObjType): PathPoint[] {
  return (BY_TYPE.get(type) ?? BY_TYPE.get('path')!).toPath();
}

/** 圆角烘焙用的尖角折线底稿；曲线型图形回退到矩形 */
export function sharpPolylineForType(type: ObjType): PathPoint[] {
  switch (type) {
    case 'rect':
      return [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 1, y: 1 },
        { x: 0, y: 1 },
      ];
    case 'triangle':
      return triangleToPath();
    case 'diamond':
      return diamondToPath();
    case 'star':
      return starToPath(5);
    case 'burst':
      return burstToPath(8);
    case 'hexagon':
      return hexagonToPath();
    case 'pentagon':
      return pentagonToPath();
    case 'arrow':
      return arrowToPath();
    case 'cross':
      return crossToPath();
    case 'bolt':
      return boltToPath();
    case 'parallelogram':
      return parallelogramToPath();
    case 'trapezoid':
      return trapezoidToPath();
    default:
      return sharpPolylineForType('rect');
  }
}

function isPolylinePath(points: PathPoint[]) {
  return normalizePath(points).every((p) => {
    const hasCubic =
      (p.ix != null && p.iy != null) || (p.ox != null && p.oy != null) || (p.cx != null && p.cy != null);
    return !hasCubic;
  });
}

/**
 * 将尖角折线按圆角半径烘焙为可编辑路径：
 * 每个角 → 切入点 + 圆角弧中点 + 切出点（弧中点可拖）。
 */
export function bakeCornerRadiusPath(
  sharp: PathPoint[],
  radiusPx: number,
  w: number,
  h: number,
): PathPoint[] {
  const pts = normalizePath(sharp).map((p) => ({ x: p.x, y: p.y }));
  const n = pts.length;
  if (n < 3) return pts;
  const aw = Math.max(1e-6, w);
  const ah = Math.max(1e-6, h);
  if (radiusPx <= 0.01) return pts;

  const out: PathPoint[] = [];
  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n];
    const cur = pts[i];
    const next = pts[(i + 1) % n];
    const P = { x: prev.x * aw, y: prev.y * ah };
    const C = { x: cur.x * aw, y: cur.y * ah };
    const N = { x: next.x * aw, y: next.y * ah };
    const v1x = C.x - P.x;
    const v1y = C.y - P.y;
    const v2x = N.x - C.x;
    const v2y = N.y - C.y;
    const len1 = Math.hypot(v1x, v1y) || 1;
    const len2 = Math.hypot(v2x, v2y) || 1;
    const r = Math.min(radiusPx, len1 * 0.45, len2 * 0.45);
    if (r < 0.35) {
      out.push({ x: cur.x, y: cur.y });
      continue;
    }
    const p1 = { x: C.x - (v1x / len1) * r, y: C.y - (v1y / len1) * r };
    const p2 = { x: C.x + (v2x / len2) * r, y: C.y + (v2y / len2) * r };
    // 二次弧中点（t=0.5）≈ 圆角轮廓中点，作为可拖路径点
    const mid = {
      x: 0.25 * p1.x + 0.5 * C.x + 0.25 * p2.x,
      y: 0.25 * p1.y + 0.5 * C.y + 0.25 * p2.y,
    };
    out.push(
      { x: p1.x / aw, y: p1.y / ah },
      { x: mid.x / aw, y: mid.y / ah },
      { x: p2.x / aw, y: p2.y / ah },
    );
  }
  return out;
}

/** 解析/刷新圆角：写入 path，保留 sharpPath 底稿 */
export function applyCornerRadiusToObject(
  obj: {
    type: ObjType;
    path?: PathPoint[];
    sharpPath?: PathPoint[];
    props: { frame: { w: number; h: number }; cornerRadius: number };
  },
  radiusPx: number,
) {
  const r = Math.max(0, radiusPx);
  const prevR = obj.props.cornerRadius ?? 0;

  if (!obj.sharpPath?.length) {
    if (obj.path?.length && isPolylinePath(obj.path) && prevR <= 0.01) {
      obj.sharpPath = normalizePath(obj.path).map((p) => ({ x: p.x, y: p.y }));
    } else {
      const baseType = obj.type === 'path' ? 'rect' : obj.type;
      obj.sharpPath = sharpPolylineForType(baseType);
    }
  }

  obj.props.cornerRadius = r;
  const w = Math.max(1, obj.props.frame.w);
  const h = Math.max(1, obj.props.frame.h);
  if (r <= 0.01) {
    obj.path = normalizePath(obj.sharpPath).map((p) => ({ x: p.x, y: p.y }));
  } else {
    obj.path = bakeCornerRadiusPath(obj.sharpPath, Math.min(r, Math.min(w, h) / 2), w, h);
  }
}

/** 三次贝塞尔上一点 */
function cubicAt(
  p0: { x: number; y: number },
  c1: { x: number; y: number },
  c2: { x: number; y: number },
  p1: { x: number; y: number },
  t: number,
) {
  const u = 1 - t;
  const uu = u * u;
  const tt = t * t;
  return {
    x: uu * u * p0.x + 3 * uu * t * c1.x + 3 * u * tt * c2.x + tt * t * p1.x,
    y: uu * u * p0.y + 3 * uu * t * c1.y + 3 * u * tt * c2.y + tt * t * p1.y,
  };
}

function pathSegmentControls(prev: PathPoint, cur: PathPoint) {
  const p0 = { x: prev.x, y: prev.y };
  const p1 = { x: cur.x, y: cur.y };
  const hasOut = prev.ox != null && prev.oy != null;
  const hasIn = cur.ix != null && cur.iy != null;
  if (hasOut && hasIn) {
    return { c1: { x: prev.ox!, y: prev.oy! }, c2: { x: cur.ix!, y: cur.iy! } };
  }
  if (hasOut) return { c1: { x: prev.ox!, y: prev.oy! }, c2: { ...p1 } };
  if (hasIn) return { c1: { ...p0 }, c2: { x: cur.ix!, y: cur.iy! } };
  return { c1: { ...p0 }, c2: { ...p1 } };
}

/** 将闭合路径展成密折线（沿贝塞尔采样） */
function flattenClosedPath(points: PathPoint[], stepsPerSeg = 20): { x: number; y: number }[] {
  const pts = normalizePath(points);
  if (!pts.length) return [];
  if (pts.length === 1) return [{ x: pts[0].x, y: pts[0].y }];
  const out: { x: number; y: number }[] = [];
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const prev = pts[i];
    const cur = pts[(i + 1) % n];
    const p0 = { x: prev.x, y: prev.y };
    const p1 = { x: cur.x, y: cur.y };
    const { c1, c2 } = pathSegmentControls(prev, cur);
    if (i === 0) out.push({ ...p0 });
    for (let s = 1; s <= stepsPerSeg; s++) {
      out.push(cubicAt(p0, c1, c2, p1, s / stepsPerSeg));
    }
  }
  if (out.length > 1) {
    const a = out[0];
    const b = out[out.length - 1];
    if (Math.hypot(a.x - b.x, a.y - b.y) < 1e-6) out.pop();
  }
  return out;
}

/** 按弧长均匀重采样闭合折线 */
function resamplePolyline(pts: { x: number; y: number }[], count: number): { x: number; y: number }[] {
  const cnt = count < 3 ? 3 : count;
  if (!pts.length) return Array.from({ length: cnt }, () => ({ x: 0.5, y: 0.5 }));
  if (pts.length === 1) return Array.from({ length: cnt }, () => ({ ...pts[0] }));

  const n = pts.length;
  const segLens: number[] = [];
  let total = 0;
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const L = Math.hypot(b.x - a.x, b.y - a.y);
    segLens.push(L);
    total += L;
  }
  if (total < 1e-9) return Array.from({ length: cnt }, () => ({ ...pts[0] }));

  const out: { x: number; y: number }[] = [];
  for (let i = 0; i < cnt; i++) {
    let target = (i / cnt) * total;
    if (target >= total) target = total - 1e-9;
    let acc = 0;
    for (let s = 0; s < n; s++) {
      const L = segLens[s];
      if (acc + L >= target || s === n - 1) {
        const u = L < 1e-9 ? 0 : (target - acc) / L;
        const a = pts[s];
        const b = pts[(s + 1) % n];
        out.push({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u });
        break;
      }
      acc += L;
    }
  }
  return out;
}

function rotatePoly(pts: { x: number; y: number }[], shift: number) {
  const n = pts.length;
  const k = ((shift % n) + n) % n;
  if (!k) return pts.map((p) => ({ ...p }));
  return pts
    .slice(k)
    .concat(pts.slice(0, k))
    .map((p) => ({ ...p }));
}

/** 循环错位 + 绕向翻转，使 B 与 A 对应点距离最小 */
function bestAlignPoly(
  a: { x: number; y: number }[],
  b: { x: number; y: number }[],
): { x: number; y: number }[] {
  const n = a.length;
  if (n < 3 || b.length !== n) return b.map((p) => ({ ...p }));

  const score = (bb: { x: number; y: number }[]) => {
    let s = 0;
    for (let i = 0; i < n; i++) {
      const dx = a[i].x - bb[i].x;
      const dy = a[i].y - bb[i].y;
      s += dx * dx + dy * dy;
    }
    return s;
  };

  let best = b.map((p) => ({ ...p }));
  let bestScore = score(best);

  for (let k = 1; k < n; k++) {
    const cand = rotatePoly(b, k);
    const sc = score(cand);
    if (sc < bestScore) {
      bestScore = sc;
      best = cand;
    }
  }

  const rev = b
    .slice()
    .reverse()
    .map((p) => ({ ...p }));
  for (let k = 0; k < n; k++) {
    const cand = rotatePoly(rev, k);
    const sc = score(cand);
    if (sc < bestScore) {
      bestScore = sc;
      best = cand;
    }
  }
  return best;
}

function morphSampleCount(aLen: number, bLen: number): number {
  const n = Math.max(aLen, bLen, 16) * 4;
  return Math.max(48, Math.min(96, n));
}

/**
 * 把路径统一到 count 个点（沿真实曲线弧长采样）。
 * 形变中间帧用折线点，避免按索引硬插导致乱形。
 */
export function resamplePath(points: PathPoint[], count: number): PathPoint[] {
  const src = normalizePath(points);
  if (!src.length) return ellipseToPath(Math.max(4, count));
  const flat = flattenClosedPath(src, 24);
  const resampled = resamplePolyline(flat, count);
  return resampled.map((p) => ({ x: p.x, y: p.y }));
}

export function matchPathPair(a: PathPoint[], b: PathPoint[]): [PathPoint[], PathPoint[]] {
  const n = morphSampleCount(a.length, b.length);
  const pa = resamplePath(a, n);
  const pb = resamplePath(b, n);
  const aligned = bestAlignPoly(pa, pb);
  return [pa, aligned.map((p) => ({ x: p.x, y: p.y }))];
}

export function lerpPath(a: PathPoint[], b: PathPoint[], t: number): PathPoint[] {
  if (t <= 0) return normalizePath(a).map((p) => ({ ...p }));
  if (t >= 1) return normalizePath(b).map((p) => ({ ...p }));
  const [pa, pb] = matchPathPair(a, b);
  return pa.map((p, i) => {
    const q = pb[i];
    return { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t };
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

