import { LarkObject, PathPoint, Vec2 } from '../model/schema';
import { ResolvedObject } from './engine';
import { normalizePath, pointHasHandles } from './pathEdit';
import { shapeToPath } from './pathMorph';

export interface RenderOptions {
  selectedId?: string | null;
  /** marquee selection — all of these draw a highlight, selectedId keeps the handles */
  selectedIds?: string[];
  /** 当前选中的路径端点下标，用于高亮双手柄 */
  selectedPathIndex?: number | null;
  showHandles?: boolean;
  background?: string;
  /** 画布单位的网格间距；配合 hairline 保证线宽恒为 1 物理像素 */
  grid?: { size: number; hairline: number } | null;
  /** 洋葱皮：在主体之下叠加的半透明前后帧（染色由调用方改 object.props.color 完成） */
  onion?: { objects: ResolvedObject[]; opacity: number }[];
}

function drawGrid(ctx: CanvasRenderingContext2D, w: number, h: number, size: number, hairline: number) {
  if (size <= 0) return;
  ctx.save();
  ctx.lineWidth = hairline;
  ctx.strokeStyle = 'rgba(255,255,255,0.07)';
  ctx.beginPath();
  for (let x = size; x < w; x += size) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
  }
  for (let y = size; y < h; y += size) {
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
  }
  ctx.stroke();
  // center axes read stronger than the rest of the grid
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.moveTo(w / 2, 0);
  ctx.lineTo(w / 2, h);
  ctx.moveTo(0, h / 2);
  ctx.lineTo(w, h / 2);
  ctx.stroke();
  ctx.restore();
}

function buildPath(ctx: CanvasRenderingContext2D, points: PathPoint[], w: number, h: number) {
  const pts = normalizePath(points);
  if (!pts.length) return;
  ctx.moveTo(pts[0].x * w, pts[0].y * h);
  const n = pts.length;
  for (let i = 1; i <= n; i++) {
    const prev = pts[i - 1];
    const cur = pts[i % n];
    const ox = prev.ox;
    const oy = prev.oy;
    const ix = cur.ix;
    const iy = cur.iy;
    if (ox != null && oy != null && ix != null && iy != null) {
      ctx.bezierCurveTo(ox * w, oy * h, ix * w, iy * h, cur.x * w, cur.y * h);
    } else if (ox != null && oy != null) {
      ctx.quadraticCurveTo(ox * w, oy * h, cur.x * w, cur.y * h);
    } else if (ix != null && iy != null) {
      ctx.quadraticCurveTo(ix * w, iy * h, cur.x * w, cur.y * h);
    } else if (cur.cx != null && cur.cy != null) {
      ctx.quadraticCurveTo(cur.cx * w, cur.cy * h, cur.x * w, cur.y * h);
    } else {
      ctx.lineTo(cur.x * w, cur.y * h);
    }
    if (i === n) break; // closed: last segment drawn; closePath below
  }
  ctx.closePath();
}

/** Apply pseudo-3D: squash based on rotation about X/Y */
function applyPseudo3D(
  ctx: CanvasRenderingContext2D,
  obj: LarkObject,
  cx: number,
  cy: number,
) {
  const t = obj.props.transform3D;
  if (!t.angle && !t.pivotX && !t.pivotY) return;
  const rad = (t.angle * Math.PI) / 180;
  const sx = Math.max(0.05, Math.cos(rad * t.pivotY));
  const sy = Math.max(0.05, Math.cos(rad * t.pivotX));
  ctx.translate(cx, cy);
  ctx.scale(sx, sy);
  ctx.translate(-cx, -cy);
}

export function renderScene(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  resolved: ResolvedObject[],
  options: RenderOptions = {},
) {
  const bg = options.background ?? '#0b0b0d';
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvasW, canvasH);

  if (options.grid) drawGrid(ctx, canvasW, canvasH, options.grid.size, options.grid.hairline);

  for (const layer of options.onion ?? []) {
    ctx.save();
    ctx.globalAlpha = layer.opacity;
    for (const item of layer.objects) drawObject(ctx, item, false, false, null);
    ctx.restore();
  }

  const multi = options.selectedIds;
  for (const item of resolved) {
    const isPrimary = options.selectedId === item.object.id;
    drawObject(
      ctx,
      item,
      isPrimary,
      options.showHandles !== false,
      isPrimary ? options.selectedPathIndex ?? null : null,
    );
    // secondary marquee members get a plain outline, no handles
    if (!isPrimary && multi?.includes(item.object.id)) {
      const b = getObjectBounds(item.object);
      ctx.save();
      ctx.strokeStyle = 'rgba(91,124,250,0.85)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 2]);
      ctx.strokeRect(b.x, b.y, b.w, b.h);
      ctx.restore();
    }
  }
  ctx.restore();
}

export function getScaledBounds(obj: LarkObject, scaleMul: Vec2 = { x: 1, y: 1 }) {
  const p = obj.props;
  const sx = Math.max(0.01, p.scale.x * scaleMul.x);
  const sy = Math.max(0.01, p.scale.y * scaleMul.y);
  const baseX = p.frame.x + p.translation.x;
  const baseY = p.frame.y + p.translation.y;
  const aw = p.frame.w;
  const ah = p.frame.h;
  const ax = baseX + aw * p.rotation.anchorX;
  const ay = baseY + ah * p.rotation.anchorY;
  const w = Math.max(1, aw * sx);
  const h = Math.max(1, ah * sy);
  return {
    x: ax - w * p.rotation.anchorX,
    y: ay - h * p.rotation.anchorY,
    w,
    h,
    ax,
    ay,
  };
}

export function drawObject(
  ctx: CanvasRenderingContext2D,
  item: ResolvedObject,
  selected: boolean,
  showHandles: boolean,
  selectedPathIndex: number | null = null,
) {
  const obj = item.object;
  const p = obj.props;
  const opacity = Math.max(0, Math.min(1, p.opacity * item.opacityMul));
  if (opacity <= 0.001) return;

  const { x, y, w, h, ax, ay } = getScaledBounds(obj, item.scaleMul);

  ctx.save();
  ctx.globalAlpha = opacity;
  applyPseudo3D(ctx, obj, ax, ay);
  ctx.translate(ax, ay);
  ctx.rotate((p.rotation.angle * Math.PI) / 180);
  ctx.scale(p.flipH ? -1 : 1, p.flipV ? -1 : 1);
  ctx.translate(-ax, -ay);

  ctx.fillStyle = p.color;
  ctx.beginPath();
  const pathEdit = !!obj.path?.length;
  if (obj.type === 'ellipse' && !pathEdit) {
    ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
  } else if (obj.type === 'rect' && !pathEdit) {
    ctx.rect(x, y, w, h);
  } else if (obj.type === 'pill' && !pathEdit) {
    const r = Math.min(w, h) / 2;
    roundRect(ctx, x, y, w, h, r);
  } else {
    const pts = obj.path?.length ? obj.path : shapeToPath(obj.type);
    ctx.translate(x, y);
    buildPath(ctx, pts, w, h);
    ctx.translate(-x, -y);
  }
  ctx.fill();

  if (selected && showHandles) {
    ctx.globalAlpha = 1;
    if (pathEdit) {
      ctx.setLineDash([3, 4]);
      ctx.strokeStyle = 'rgba(91,140,255,0.28)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      ctx.setLineDash([]);
      const hs = 5;
      ctx.fillStyle = 'rgba(91,140,255,0.85)';
      ctx.fillRect(x + w - hs / 2, y + h - hs / 2, hs, hs);

      const pts = normalizePath(obj.path!);

      // 1) 先画所有端点（PS 风格小空心方块，避免挡住控制柄）
      pts.forEach((pt, i) => {
        const px = x + pt.x * w;
        const py = y + pt.y * h;
        const selected = selectedPathIndex === i;
        const s = selected ? 3.5 : 3;
        ctx.lineWidth = 1;
        ctx.fillStyle = selected ? '#1e6fff' : '#ffffff';
        ctx.strokeStyle = selected ? '#ffffff' : '#1a1a1a';
        ctx.fillRect(px - s / 2, py - s / 2, s, s);
        ctx.strokeRect(px - s / 2, py - s / 2, s, s);
      });

      // 2) 再画当前端点的方向线 + 控制柄（画在最上层，类似 PS）
      if (selectedPathIndex != null) {
        const pt = pts[selectedPathIndex];
        if (pt && pointHasHandles(pt)) {
          const px = x + pt.x * w;
          const py = y + pt.y * h;
          const drawArm = (hx: number | undefined, hy: number | undefined) => {
            if (hx == null || hy == null) return;
            const cpx = x + hx * w;
            const cpy = y + hy * h;
            ctx.strokeStyle = 'rgba(40,40,40,0.85)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(cpx, cpy);
            ctx.stroke();
            // 控制柄：小圆，白底深边，不与端点抢视觉
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(cpx, cpy, 2.6, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#222222';
            ctx.lineWidth = 1;
            ctx.stroke();
          };
          drawArm(pt.ix, pt.iy);
          drawArm(pt.ox, pt.oy);

          // 选中端点再描一次，保证在方向线之上但仍小于控制柄命中区
          const s = 3.5;
          ctx.fillStyle = '#1e6fff';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1;
          ctx.fillRect(px - s / 2, py - s / 2, s, s);
          ctx.strokeRect(px - s / 2, py - s / 2, s, s);
        }
      }    } else {
      ctx.strokeStyle = '#5b8cff';
      ctx.lineWidth = 1.25;
      ctx.strokeRect(x - 1, y - 1, w + 2, h + 2);
      const hs = 7;
      const corners: Vec2[] = [
        { x, y },
        { x: x + w, y },
        { x, y: y + h },
        { x: x + w, y: y + h },
      ];
      ctx.fillStyle = '#5b8cff';
      for (const c of corners) {
        ctx.fillRect(c.x - hs / 2, c.y - hs / 2, hs, hs);
      }
    }
  }
  ctx.restore();
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}


export function hitTest(
  resolved: ResolvedObject[],
  px: number,
  py: number,
): string | null {
  for (let i = resolved.length - 1; i >= 0; i--) {
    const b = getScaledBounds(resolved[i].object, resolved[i].scaleMul);
    if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) {
      return resolved[i].object.id;
    }
  }
  return null;
}

export function getObjectBounds(obj: LarkObject, scaleMul: Vec2 = { x: 1, y: 1 }) {
  const b = getScaledBounds(obj, scaleMul);
  return { x: b.x, y: b.y, w: b.w, h: b.h };
}
