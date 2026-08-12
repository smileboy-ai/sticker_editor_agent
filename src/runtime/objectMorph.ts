import { AnimatableProp, EaseCurve, LarkObject, LarkState, PathPoint } from '../model/schema';
import { addKeyframeAt } from './engine';
import { encodePath, shapeToPath } from './pathMorph';
import { normalizePath } from './pathEdit';
import { getObjectCenter, setObjectCenter } from './render';

/** 深拷贝路径点（含手柄），保证关键帧与画布轮廓一致 */
function clonePath(points: PathPoint[]): PathPoint[] {
  return normalizePath(points).map((p) => ({ ...p }));
}

/** 取物体当前可形变轮廓（已有 path 优先，否则按类型生成） */
export function getObjectShapePath(obj: LarkObject): PathPoint[] {
  if (obj.path?.length) return clonePath(obj.path);
  const t = obj.type === 'path' ? 'ellipse' : obj.type;
  return clonePath(shapeToPath(t));
}

export interface MorphToObjectOptions {
  /** 变形开始时间（秒） */
  t0: number;
  /** 变形结束时间（秒） */
  t1: number;
  curve?: EaseCurve;
}

/**
 * 让 fromId 物体在 [t0,t1] 内形变成 toId。
 * 形状/宽高/缩放/颜色对齐目标；位置保持在原中心（不飞到目标坐标）。
 */
export function morphObjectToObject(
  state: LarkState,
  fromId: string,
  toId: string,
  opts: MorphToObjectOptions,
): LarkState {
  if (fromId === toId) return state;
  let next = JSON.parse(JSON.stringify(state)) as LarkState;
  const from = next.objects.find((o) => o.id === fromId);
  const to = next.objects.find((o) => o.id === toId);
  if (!from || !to) return state;

  const t0 = Math.min(opts.t0, opts.t1);
  let t1 = Math.max(opts.t0, opts.t1);
  if (Math.abs(t1 - t0) < 0.05) t1 = t0 + 0.5;
  const curve = opts.curve || 'easeInOut';

  const pathA = getObjectShapePath(from);
  const pathB = getObjectShapePath(to);

  const startFrame = { ...from.props.frame };
  const startColor = from.props.color;
  const startOpacity = from.props.opacity;
  const startRot = from.props.rotation.angle;
  const startScale = { ...from.props.scale };
  const startCenter = getObjectCenter(from);

  // 结束：尺寸/缩放等用目标的，中心仍留在原地
  const endColor = to.props.color;
  const endOpacity = to.props.opacity;
  const endRot = to.props.rotation.angle;
  const endScale = { ...to.props.scale };

  from.type = 'path';
  from.path = clonePath(pathB);
  delete from.sharpPath;
  from.props.cornerRadius = 0;

  from.props.frame = { ...startFrame, w: to.props.frame.w, h: to.props.frame.h };
  setObjectCenter(from, startCenter.x, startCenter.y);
  const endFrame = { ...from.props.frame };

  from.props.color = endColor;
  from.props.opacity = endOpacity;
  from.props.rotation = {
    ...from.props.rotation,
    angle: endRot,
    anchorX: to.props.rotation.anchorX,
    anchorY: to.props.rotation.anchorY,
  };
  from.props.scale = { ...endScale };
  from.props.flipH = to.props.flipH;
  from.props.flipV = to.props.flipV;

  if (from.motionPath) {
    from.motionPath = { ...from.motionPath, enabled: false };
  }

  const add = (prop: AnimatableProp, t: number, value: number | string) => {
    next = addKeyframeAt(next, fromId, prop, t, value, curve);
  };

  add('path', t0, encodePath(pathA));
  add('path', t1, encodePath(pathB));

  // 位置：保持中心，随宽高变化微调 frame.x/y；不对齐到目标坐标
  add('frame.x', t0, startFrame.x);
  add('frame.y', t0, startFrame.y);
  add('frame.w', t0, startFrame.w);
  add('frame.h', t0, startFrame.h);
  add('frame.x', t1, endFrame.x);
  add('frame.y', t1, endFrame.y);
  add('frame.w', t1, endFrame.w);
  add('frame.h', t1, endFrame.h);

  add('color', t0, startColor);
  add('color', t1, endColor);
  add('opacity', t0, startOpacity);
  add('opacity', t1, endOpacity);
  add('rotation.angle', t0, startRot);
  add('rotation.angle', t1, endRot);
  add('scale.x', t0, startScale.x);
  add('scale.y', t0, startScale.y);
  add('scale.x', t1, endScale.x);
  add('scale.y', t1, endScale.y);

  if (t1 > next.duration) {
    next.duration = Math.ceil(t1 * 20) / 20;
  }

  return next;
}
