import { LarkObject, MotionPath, MotionSegmentTiming, PathPoint, Vec2 } from '../model/schema';
import { normalizePath } from './pathEdit';
import { ease } from './ease';

function cubicAt(p0: Vec2, c1: Vec2, c2: Vec2, p1: Vec2, t: number): Vec2 {
  const u = 1 - t;
  const uu = u * u;
  const tt = t * t;
  return {
    x: uu * u * p0.x + 3 * uu * t * c1.x + 3 * u * tt * c2.x + tt * t * p1.x,
    y: uu * u * p0.y + 3 * uu * t * c1.y + 3 * u * tt * c2.y + tt * t * p1.y,
  };
}

function segmentControls(prev: PathPoint, cur: PathPoint): { c1: Vec2; c2: Vec2; curved: boolean } {
  const p0 = { x: prev.x, y: prev.y };
  const p1 = { x: cur.x, y: cur.y };
  const hasOut = prev.ox != null && prev.oy != null;
  const hasIn = cur.ix != null && cur.iy != null;
  if (hasOut && hasIn) {
    return { c1: { x: prev.ox!, y: prev.oy! }, c2: { x: cur.ix!, y: cur.iy! }, curved: true };
  }
  if (hasOut) {
    return { c1: { x: prev.ox!, y: prev.oy! }, c2: { x: p1.x, y: p1.y }, curved: true };
  }
  if (hasIn) {
    return { c1: { x: p0.x, y: p0.y }, c2: { x: cur.ix!, y: cur.iy! }, curved: true };
  }
  return { c1: p0, c2: p1, curved: false };
}

export type MotionSegment = {
  p0: Vec2;
  c1: Vec2;
  c2: Vec2;
  p1: Vec2;
  length: number;
  /** cumulative length at end of this segment */
  endLen: number;
};

/** 按弧长建表，用于均匀沿轨迹采样 */
export function buildMotionSegments(points: PathPoint[], closed = false): MotionSegment[] {
  const pts = normalizePath(points);
  if (pts.length < 2) return [];
  const segs: MotionSegment[] = [];
  const count = closed ? pts.length : pts.length - 1;
  let acc = 0;
  const steps = 24;
  for (let i = 0; i < count; i++) {
    const prev = pts[i];
    const cur = pts[(i + 1) % pts.length];
    const p0 = { x: prev.x, y: prev.y };
    const p1 = { x: cur.x, y: cur.y };
    const { c1, c2 } = segmentControls(prev, cur);
    let len = 0;
    let last = p0;
    for (let s = 1; s <= steps; s++) {
      const pt = cubicAt(p0, c1, c2, p1, s / steps);
      len += Math.hypot(pt.x - last.x, pt.y - last.y);
      last = pt;
    }
    acc += len;
    segs.push({ p0, c1, c2, p1, length: len, endLen: acc });
  }
  return segs;
}

export function motionPathTotalLength(points: PathPoint[], closed = false): number {
  const segs = buildMotionSegments(points, closed);
  return segs.length ? segs[segs.length - 1].endLen : 0;
}

/** u ∈ [0,1] 按弧长比例取点 */
export function pointOnMotionPath(points: PathPoint[], u: number, closed = false): Vec2 | null {
  const segs = buildMotionSegments(points, closed);
  if (!segs.length) {
    if (points.length === 1) return { x: points[0].x, y: points[0].y };
    return null;
  }
  const total = segs[segs.length - 1].endLen;
  if (total < 1e-9) return { ...segs[0].p0 };
  const target = Math.min(1, Math.max(0, u)) * total;
  for (const seg of segs) {
    const startLen = seg.endLen - seg.length;
    if (target <= seg.endLen + 1e-9) {
      const local = seg.length < 1e-9 ? 0 : (target - startLen) / seg.length;
      return cubicAt(seg.p0, seg.c1, seg.c2, seg.p1, local);
    }
  }
  const last = segs[segs.length - 1];
  return { ...last.p1 };
}

/** u ∈ [0,1] 取某一段上的点 */
export function pointOnMotionSegment(
  points: PathPoint[],
  segIndex: number,
  u: number,
  closed = false,
): Vec2 | null {
  const segs = buildMotionSegments(points, closed);
  if (!segs.length || segIndex < 0 || segIndex >= segs.length) {
    if (points.length === 1) return { x: points[0].x, y: points[0].y };
    return null;
  }
  const seg = segs[segIndex];
  const t = Math.min(1, Math.max(0, u));
  return cubicAt(seg.p0, seg.c1, seg.c2, seg.p1, t);
}

export function motionSegmentCount(points: PathPoint[], closed = false): number {
  if (points.length < 2) return 0;
  return closed ? points.length : points.length - 1;
}

/** 保证 segments 与段数一致；可均分整体 t0..t1 */
export function syncMotionSegmentTimings(
  mp: MotionPath,
  opts?: { redistribute?: boolean },
): MotionSegmentTiming[] {
  const n = motionSegmentCount(mp.points, !!mp.closed);
  if (n < 1) return [];
  const g0 = Math.min(mp.t0, mp.t1);
  const g1 = Math.max(mp.t0, mp.t1);
  const span = Math.max(1e-6, g1 - g0);
  const existing = mp.segments || [];
  if (!opts?.redistribute && existing.length === n) {
    return existing.map((s) => ({ t0: s.t0, t1: s.t1 }));
  }
  // 尽量保留已有段，仅增补/裁剪
  if (!opts?.redistribute && existing.length > 0) {
    const out: MotionSegmentTiming[] = [];
    for (let i = 0; i < n; i++) {
      if (i < existing.length) {
        out.push({ t0: existing[i].t0, t1: existing[i].t1 });
      } else {
        const prev = out[i - 1];
        const dur = Math.max(0.1, prev.t1 - prev.t0 || span / n);
        out.push({ t0: prev.t1, t1: prev.t1 + dur });
      }
    }
    return out;
  }
  const step = span / n;
  return Array.from({ length: n }, (_, i) => ({
    t0: g0 + step * i,
    t1: g0 + step * (i + 1),
  }));
}

/** 根据状态时间计算轨迹上的中心点；未启用时返回 null */
export function sampleMotionPathAtTime(mp: MotionPath, time: number): Vec2 | null {
  if (!mp.enabled || !mp.points?.length) return null;
  if (mp.points.length === 1) return { x: mp.points[0].x, y: mp.points[0].y };
  const closed = !!mp.closed;
  const timings = syncMotionSegmentTimings(mp);
  if (!timings.length) {
    const t0 = Math.min(mp.t0, mp.t1);
    const t1 = Math.max(mp.t0, mp.t1);
    const span = Math.max(1e-6, t1 - t0);
    let u: number;
    if (time <= t0) u = 0;
    else if (time >= t1) u = 1;
    else u = ease((time - t0) / span, mp.curve || 'linear');
    return pointOnMotionPath(mp.points, u, closed);
  }

  // 早于首段：停在起点
  const first = timings[0];
  const firstA = Math.min(first.t0, first.t1);
  if (time < firstA) return pointOnMotionSegment(mp.points, 0, 0, closed);

  // 逐段：落在时间窗内则沿该段插值；落在段间空隙则停在上一段终点
  for (let i = 0; i < timings.length; i++) {
    const a = Math.min(timings[i].t0, timings[i].t1);
    const b = Math.max(timings[i].t0, timings[i].t1);
    if (time >= a && time <= b) {
      const u = ease((time - a) / Math.max(1e-6, b - a), mp.curve || 'linear');
      return pointOnMotionSegment(mp.points, i, u, closed);
    }
    if (i + 1 < timings.length) {
      const nextA = Math.min(timings[i + 1].t0, timings[i + 1].t1);
      if (time > b && time < nextA) {
        return pointOnMotionSegment(mp.points, i, 1, closed);
      }
    }
  }

  // 晚于末段：停在终点
  return pointOnMotionSegment(mp.points, timings.length - 1, 1, closed);
}

/** 将物体中心放到轨迹采样点（不依赖 render，避免循环引用） */
export function applyMotionPathToObject(obj: LarkObject, time: number) {
  const mp = obj.motionPath;
  if (!mp) return;
  const pt = sampleMotionPathAtTime(mp, time);
  if (!pt) return;
  const p = obj.props;
  p.frame.x = pt.x - p.translation.x - p.frame.w * p.rotation.anchorX;
  p.frame.y = pt.y - p.translation.y - p.frame.h * p.rotation.anchorY;
}

export function defaultMotionPath(partial?: Partial<MotionPath>): MotionPath {
  const { points, segments, ...rest } = partial || {};
  const mp: MotionPath = {
    enabled: true,
    t0: 0,
    t1: 1,
    curve: 'linear',
    closed: false,
    ...rest,
    points: points ? points.map((p) => ({ ...p })) : [],
  };
  if (segments) mp.segments = segments.map((s) => ({ ...s }));
  else if (mp.points.length >= 2) mp.segments = syncMotionSegmentTimings(mp, { redistribute: true });
  return mp;
}

/** 在整体时长上均分各段时间，并写回 mp.t0/t1 */
export function redistributeMotionTimings(mp: MotionPath, duration?: number): MotionPath {
  const g0 = duration != null ? 0 : Math.min(mp.t0, mp.t1);
  const g1 = duration != null ? Math.max(0.1, duration) : Math.max(mp.t0, mp.t1);
  const next: MotionPath = { ...mp, t0: g0, t1: g1, points: mp.points.map((p) => ({ ...p })) };
  next.segments = syncMotionSegmentTimings(next, { redistribute: true });
  return next;
}

/** 增删锚点后同步 segments 长度 */
export function withSyncedSegmentTimings(mp: MotionPath): MotionPath {
  return {
    ...mp,
    points: mp.points.map((p) => ({ ...p })),
    segments: syncMotionSegmentTimings(mp),
  };
}

function normalizeSegTime(t0: number, t1: number): MotionSegmentTiming {
  const a = Number.isFinite(t0) ? t0 : 0;
  let b = Number.isFinite(t1) ? t1 : a + 0.5;
  if (b === a) b = a + 0.1;
  return { t0: a, t1: b };
}

/** 按各段时间窗回写整体 t0/t1 */
export function withGlobalWindowFromSegments(mp: MotionPath): MotionPath {
  const segments = syncMotionSegmentTimings(mp);
  if (!segments.length) {
    return { ...mp, points: mp.points.map((p) => ({ ...p })), segments };
  }
  const allT0 = Math.min(...segments.map((s) => Math.min(s.t0, s.t1)));
  const allT1 = Math.max(...segments.map((s) => Math.max(s.t0, s.t1)));
  return {
    ...mp,
    points: mp.points.map((p) => ({ ...p })),
    segments,
    t0: allT0,
    t1: allT1,
  };
}

/** 用起终点与时间新建一条单段轨迹（画布坐标） */
export function createMotionPathSegment(
  startCanvas: Vec2,
  endCanvas: Vec2,
  t0: number,
  t1: number,
  opts?: Partial<Pick<MotionPath, 'enabled' | 'curve' | 'closed'>>,
): MotionPath {
  const time = normalizeSegTime(t0, t1);
  return defaultMotionPath({
    enabled: true,
    curve: 'linear',
    closed: false,
    ...opts,
    points: [
      { x: startCanvas.x, y: startCanvas.y },
      { x: endCanvas.x, y: endCanvas.y },
    ],
    segments: [time],
    t0: Math.min(time.t0, time.t1),
    t1: Math.max(time.t0, time.t1),
  });
}

/** 在现有轨迹末尾追加一段：起点接最后锚点，写入终点与本段时间 */
export function appendMotionSegment(
  mp: MotionPath,
  endCanvas: Vec2,
  t0: number,
  t1: number,
): MotionPath {
  const time = normalizeSegTime(t0, t1);
  const points = [...mp.points.map((p) => ({ ...p })), { x: endCanvas.x, y: endCanvas.y }];
  const existing = syncMotionSegmentTimings(mp);
  return withGlobalWindowFromSegments({
    ...mp,
    points,
    segments: [...existing, time],
  });
}

/** 整体平移轨迹（含控制柄），用于拖动物体时带动轨迹 */
export function translateMotionPath(mp: MotionPath, dx: number, dy: number): MotionPath {
  const shift = (p: PathPoint): PathPoint => {
    const n: PathPoint = { ...p, x: p.x + dx, y: p.y + dy };
    if (p.ix != null) n.ix = p.ix + dx;
    if (p.iy != null) n.iy = p.iy + dy;
    if (p.ox != null) n.ox = p.ox + dx;
    if (p.oy != null) n.oy = p.oy + dy;
    if (p.cx != null) n.cx = p.cx + dx;
    if (p.cy != null) n.cy = p.cy + dy;
    return n;
  };
  return {
    ...mp,
    points: mp.points.map(shift),
    segments: mp.segments?.map((s) => ({ ...s })),
  };
}

/** 画布坐标下手柄/锚点编辑（不钳到 0..1） */
export function moveMotionAnchor(
  points: PathPoint[],
  index: number,
  nx: number,
  ny: number,
): PathPoint[] {
  const pts = normalizePath(points.map((p) => ({ ...p })));
  const p = pts[index];
  if (!p) return pts;
  const dx = nx - p.x;
  const dy = ny - p.y;
  p.x = nx;
  p.y = ny;
  if (p.ix != null) p.ix += dx;
  if (p.iy != null) p.iy += dy;
  if (p.ox != null) p.ox += dx;
  if (p.oy != null) p.oy += dy;
  return pts;
}

export function moveMotionHandle(
  points: PathPoint[],
  index: number,
  which: 'in' | 'out',
  nx: number,
  ny: number,
  mirror: boolean,
): PathPoint[] {
  const pts = normalizePath(points.map((p) => ({ ...p })));
  const p = pts[index];
  if (!p) return pts;
  if (which === 'out') {
    p.ox = nx;
    p.oy = ny;
    if (mirror) {
      p.smooth = true;
      p.ix = p.x - (p.ox - p.x);
      p.iy = p.y - (p.oy - p.y);
    } else {
      p.smooth = false;
    }
  } else {
    p.ix = nx;
    p.iy = ny;
    if (mirror) {
      p.smooth = true;
      p.ox = p.x - (p.ix - p.x);
      p.oy = p.y - (p.iy - p.y);
    } else {
      p.smooth = false;
    }
  }
  return pts;
}

/** 为轨迹点生成平滑手柄（画布坐标；开放路径首尾只生成单侧柄） */
export function makeMotionSmoothHandles(
  points: PathPoint[],
  index: number,
  closed = false,
): PathPoint[] {
  const pts = normalizePath(points.map((p) => ({ ...p })));
  const n = pts.length;
  if (n < 2) return pts;
  const i = ((index % n) + n) % n;
  const cur = pts[i];
  const prev = closed || i > 0 ? pts[(i - 1 + n) % n] : null;
  const next = closed || i < n - 1 ? pts[(i + 1) % n] : null;

  if (!closed && i === 0 && next) {
    const tx = next.x - cur.x;
    const ty = next.y - cur.y;
    const len = Math.hypot(tx, ty) || 1;
    const dist = Math.hypot(tx, ty) * 0.33;
    cur.ox = cur.x + (tx / len) * dist;
    cur.oy = cur.y + (ty / len) * dist;
    delete cur.ix;
    delete cur.iy;
    cur.smooth = true;
    delete cur.cx;
    delete cur.cy;
    return pts;
  }
  if (!closed && i === n - 1 && prev) {
    const tx = cur.x - prev.x;
    const ty = cur.y - prev.y;
    const len = Math.hypot(tx, ty) || 1;
    const dist = Math.hypot(tx, ty) * 0.33;
    cur.ix = cur.x - (tx / len) * dist;
    cur.iy = cur.y - (ty / len) * dist;
    delete cur.ox;
    delete cur.oy;
    cur.smooth = true;
    delete cur.cx;
    delete cur.cy;
    return pts;
  }

  if (!prev || !next) return pts;
  const tx = next.x - prev.x;
  const ty = next.y - prev.y;
  const len = Math.hypot(tx, ty) || 1;
  const distIn = Math.hypot(cur.x - prev.x, cur.y - prev.y) * 0.33;
  const distOut = Math.hypot(next.x - cur.x, next.y - cur.y) * 0.33;
  cur.ix = cur.x - (tx / len) * distIn;
  cur.iy = cur.y - (ty / len) * distIn;
  cur.ox = cur.x + (tx / len) * distOut;
  cur.oy = cur.y + (ty / len) * distOut;
  cur.smooth = true;
  delete cur.cx;
  delete cur.cy;
  return pts;
}

/** 确保第 segIndex 段有可调弯曲手柄（出柄在起点、入柄在终点） */
export function ensureSegmentCurve(
  points: PathPoint[],
  segIndex: number,
  closed = false,
): PathPoint[] {
  const pts = normalizePath(points.map((p) => ({ ...p })));
  const n = pts.length;
  const count = closed ? n : Math.max(0, n - 1);
  if (segIndex < 0 || segIndex >= count) return pts;
  const a = pts[segIndex];
  const b = pts[(segIndex + 1) % n];
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  if (a.ox == null || a.oy == null) {
    a.ox = a.x + dx / 3;
    a.oy = a.y + dy / 3;
  }
  if (b.ix == null || b.iy == null) {
    b.ix = b.x - dx / 3;
    b.iy = b.y - dy / 3;
  }
  return pts;
}

/** 全部段落加默认弯曲 */
export function autoCurveAllSegments(points: PathPoint[], closed = false): PathPoint[] {
  let pts = points.map((p) => ({ ...p }));
  const n = pts.length;
  const count = closed ? n : Math.max(0, n - 1);
  for (let i = 0; i < count; i++) pts = ensureSegmentCurve(pts, i, closed);
  return pts;
}

/** 某段改为直线（去掉该段相关手柄） */
export function makeSegmentStraight(
  points: PathPoint[],
  segIndex: number,
  closed = false,
): PathPoint[] {
  const pts = normalizePath(points.map((p) => ({ ...p })));
  const n = pts.length;
  const count = closed ? n : Math.max(0, n - 1);
  if (segIndex < 0 || segIndex >= count) return pts;
  const a = pts[segIndex];
  const b = pts[(segIndex + 1) % n];
  delete a.ox;
  delete a.oy;
  delete b.ix;
  delete b.iy;
  a.smooth = false;
  b.smooth = false;
  return pts;
}

/** 命中检测：点到某段轨迹的最近距离小于阈值则返回段下标 */
export function hitTestMotionSegment(
  points: PathPoint[],
  x: number,
  y: number,
  closed = false,
  thresh = 6,
): number | null {
  const segs = buildMotionSegments(points, closed);
  if (!segs.length) return null;
  let best = -1;
  let bestDist = thresh;
  const steps = 20;
  for (let i = 0; i < segs.length; i++) {
    const seg = segs[i];
    for (let s = 0; s <= steps; s++) {
      const pt = cubicAt(seg.p0, seg.c1, seg.c2, seg.p1, s / steps);
      const d = Math.hypot(pt.x - x, pt.y - y);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    }
  }
  return best >= 0 ? best : null;
}

/**
 * 删除第 segIndex 段：去掉该段终点锚点（闭合时取模），并同步时段。
 * 若只剩不足一段则返回 undefined（清除整条轨迹）。
 */
export function deleteMotionSegment(mp: MotionPath, segIndex: number): MotionPath | undefined {
  const closed = !!mp.closed;
  const pts = mp.points.map((p) => ({ ...p }));
  const count = motionSegmentCount(pts, closed);
  if (segIndex < 0 || segIndex >= count) return mp;

  if (count <= 1 || pts.length <= 2) {
    return undefined;
  }

  const removeIdx = (segIndex + 1) % pts.length;
  pts.splice(removeIdx, 1);

  let nextClosed = closed;
  if (closed && pts.length < 3) nextClosed = false;

  const timings = syncMotionSegmentTimings(mp).filter((_, i) => i !== segIndex);
  return withSyncedSegmentTimings({
    ...mp,
    points: pts,
    closed: nextClosed,
    segments: timings,
  });
}

export function makeMotionCornerPoint(points: PathPoint[], index: number): PathPoint[] {
  const pts = normalizePath(points.map((p) => ({ ...p })));
  const p = pts[((index % pts.length) + pts.length) % pts.length];
  if (!p) return pts;
  delete p.ix;
  delete p.iy;
  delete p.ox;
  delete p.oy;
  delete p.cx;
  delete p.cy;
  p.smooth = false;
  return pts;
}

export function toggleMotionPointSmooth(
  points: PathPoint[],
  index: number,
  closed = false,
): PathPoint[] {
  const pts = normalizePath(points.map((p) => ({ ...p })));
  const p = pts[((index % pts.length) + pts.length) % pts.length];
  if (!p) return pts;
  if ((p.ix != null && p.iy != null) || (p.ox != null && p.oy != null)) {
    return makeMotionCornerPoint(pts, index);
  }
  return makeMotionSmoothHandles(pts, index, closed);
}

export function pointHasMotionHandles(p: PathPoint) {
  return (p.ix != null && p.iy != null) || (p.ox != null && p.oy != null);
}

export function strokeMotionPath(
  ctx: CanvasRenderingContext2D,
  points: PathPoint[],
  closed: boolean,
  viewScale: number,
  selectedSegIndex: number | null = null,
) {
  const pts = normalizePath(points);
  if (!pts.length) return;
  const u = 1 / Math.max(0.25, viewScale);
  const count = closed ? pts.length : pts.length - 1;

  for (let i = 0; i < count; i++) {
    const prev = pts[i];
    const cur = pts[(i + 1) % pts.length];
    const { c1, c2, curved } = segmentControls(prev, cur);
    const selected = selectedSegIndex === i;
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    if (curved) ctx.bezierCurveTo(c1.x, c1.y, c2.x, c2.y, cur.x, cur.y);
    else ctx.lineTo(cur.x, cur.y);
    ctx.strokeStyle = selected ? 'rgba(255, 209, 102, 0.95)' : 'rgba(80, 220, 160, 0.9)';
    ctx.lineWidth = Math.max((selected ? 2.2 : 1.2) * u, 0.8);
    ctx.setLineDash(selected ? [] : [4 * u, 3 * u]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // 方向箭头（约 70% 处）
  if (pts.length >= 2) {
    const tip = pointOnMotionPath(pts, 0.7, closed);
    const tip2 = pointOnMotionPath(pts, 0.72, closed);
    if (tip && tip2) {
      const ang = Math.atan2(tip2.y - tip.y, tip2.x - tip.x);
      const s = 5 * u;
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.lineTo(tip.x - Math.cos(ang - 0.45) * s * 1.6, tip.y - Math.sin(ang - 0.45) * s * 1.6);
      ctx.lineTo(tip.x - Math.cos(ang + 0.45) * s * 1.6, tip.y - Math.sin(ang + 0.45) * s * 1.6);
      ctx.closePath();
      ctx.fillStyle = 'rgba(80, 220, 160, 0.95)';
      ctx.fill();
    }
  }

  // 锚点 + 手柄
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const r = (i === 0 ? 3.5 : 2.8) * u;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fillStyle = i === 0 ? '#50dca0' : '#2a8f66';
    ctx.fill();
    ctx.strokeStyle = '#e8fff4';
    ctx.lineWidth = Math.max(0.6 * u, 0.4);
    ctx.stroke();
    if (p.ox != null && p.oy != null) {
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.ox, p.oy);
      ctx.strokeStyle = 'rgba(80,220,160,0.55)';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(p.ox, p.oy, 2.2 * u, 0, Math.PI * 2);
      ctx.fillStyle = '#7dffc0';
      ctx.fill();
    }
    if (p.ix != null && p.iy != null) {
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.ix, p.iy);
      ctx.strokeStyle = 'rgba(80,220,160,0.55)';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(p.ix, p.iy, 2.2 * u, 0, Math.PI * 2);
      ctx.fillStyle = '#7dffc0';
      ctx.fill();
    }
  }
}
