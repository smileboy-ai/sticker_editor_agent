export type EasePreset = 'linear' | 'easeIn' | 'easeOut' | 'easeInOut';

/** 预设名，或 `cubic-bezier(x1,y1,x2,y2)`。旧工程只会出现预设名。 */
export type EaseCurve = EasePreset | (string & {});

export function parseBezier(curve: EaseCurve): [number, number, number, number] | null {
  const m = /^cubic-bezier\(([-\d.]+),([-\d.]+),([-\d.]+),([-\d.]+)\)$/.exec(String(curve).replace(/\s/g, ''));
  if (!m) return null;
  const v = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])] as [number, number, number, number];
  return v.some((n) => Number.isNaN(n)) ? null : v;
}

export function formatBezier(x1: number, y1: number, x2: number, y2: number): string {
  const r = (n: number) => Math.round(n * 100) / 100;
  return `cubic-bezier(${r(x1)},${r(y1)},${r(x2)},${r(y2)})`;
}

export type ObjType =
  | 'ellipse'
  | 'rect'
  | 'triangle'
  | 'diamond'
  | 'star'
  | 'heart'
  | 'crescent'
  | 'pill'
  | 'semicircle'
  | 'arc'
  | 'trapezoid'
  | 'hexagon'
  | 'cross'
  | 'bolt'
  | 'teardrop'
  | 'wave'
  | 'burst'
  | 'pentagon'
  | 'parallelogram'
  | 'arrow'
  | 'line'
  | 'arrowLine'
  | 'zigzag'
  | 'path';

export type AppearType = 'fade' | 'scale' | 'fadeScale' | 'none';

export interface Vec2 {
  x: number;
  y: number;
}

export interface PathPoint {
  x: number;
  y: number;
  /**
   * 旧版二次曲线控制点（兼容）；归一化后会转成 ix/iy 或 ox/oy
   * @deprecated use ix/iy/ox/oy
   */
  cx?: number;
  cy?: number;
  /** 入向控制柄（绝对局部坐标 0..1），Figma 的 incoming handle */
  ix?: number;
  iy?: number;
  /** 出向控制柄（绝对局部坐标 0..1），Figma 的 outgoing handle */
  ox?: number;
  oy?: number;
  /** 拖曳一侧手柄时是否镜像另一侧（Alt 开启） */
  smooth?: boolean;
}

export interface RotationProps {
  anchorX: number;
  anchorY: number;
  angle: number;
}

export interface Transform3DProps {
  anchorX: number;
  anchorY: number;
  pivotX: number;
  pivotY: number;
  angle: number;
}

export interface AppearProps {
  type: AppearType;
  duration: number;
  curve: EaseCurve;
}

export interface ObjectProps {
  opacity: number;
  color: string;
  /** top-left + size in canvas units */
  frame: { x: number; y: number; w: number; h: number };
  scale: Vec2;
  translation: Vec2;
  rotation: RotationProps;
  transform3D: Transform3DProps;
  appear: AppearProps;
  disappear: AppearProps;
  /** 0 = ignore LOOK; 1 = full follow */
  lookWeight: number;
  flipH: boolean;
  flipV: boolean;
  /**
   * 圆角半径（画布单位）。用于矩形及折线型多边形（三角/菱形/星形等无曲线手柄时）。
   * 0 = 尖角；会自动钳制到不超过短边一半。
   */
  cornerRadius: number;
  /** 是否填充；线条类默认 false */
  fill: boolean;
  /** 描边宽度（画布单位）；0 = 不描边 */
  strokeWidth: number;
}

/** 单段轨迹的执行时间窗（秒） */
export interface MotionSegmentTiming {
  t0: number;
  t1: number;
}

/** 物体中心沿画布轨迹运动（点坐标为画布绝对单位，非局部 0..1） */
export interface MotionPath {
  points: PathPoint[];
  /** 启用后播放时覆盖中心位置 */
  enabled: boolean;
  /** 整体起始时间（秒）；无分段时间时使用 */
  t0: number;
  /** 整体结束时间（秒） */
  t1: number;
  curve: EaseCurve;
  closed?: boolean;
  /**
   * 每段独立执行时间。长度应等于段数；
   * 缺省时按整体 t0..t1 均分。
   */
  segments?: MotionSegmentTiming[];
}

export interface LarkObject {
  id: string;
  name: string;
  type: ObjType;
  /** 隐藏后不参与渲染、命中测试与导出；字段缺省即可见（兼容旧 .lark） */
  hidden?: boolean;
  /** for path objects: points in object-local 0..1 space */
  path?: PathPoint[];
  /**
   * 圆角烘焙用的尖角折线底稿（局部 0..1）。
   * 调节圆角时从此路径生成带「弧中点」的可编辑路径。
   */
  sharpPath?: PathPoint[];
  /** 中心运动轨迹（画布坐标） */
  motionPath?: MotionPath;
  /**
   * 路径是否闭合。缺省：线条类 false，其余 true。
   * 画笔可根据首尾距离自动决定。
   */
  closed?: boolean;
  props: ObjectProps;
}

export type AnimatableProp =
  | 'opacity'
  | 'color'
  | 'frame.x'
  | 'frame.y'
  | 'frame.w'
  | 'frame.h'
  | 'scale.x'
  | 'scale.y'
  | 'translation.x'
  | 'translation.y'
  | 'rotation.angle'
  | 'transform3D.angle'
  | 'transform3D.pivotX'
  | 'transform3D.pivotY'
  | 'cornerRadius'
  | 'path';

export interface Keyframe {
  t: number;
  /** 数值 / 颜色 / 路径 JSON */
  value: number | string;
  curve: EaseCurve;
}

export interface Track {
  objectId: string;
  prop: AnimatableProp;
  keyframes: Keyframe[];
}

export interface StateTransition {
  duration: number;
  curve: EaseCurve;
}

export interface LarkState {
  id: string;
  name: string;
  duration: number;
  transition: StateTransition;
  objects: LarkObject[];
  tracks: Track[];
}

export interface Scene {
  version: 1;
  name: string;
  canvas: { w: number; h: number };
  states: LarkState[];
  activeStateId: string;
  look: Vec2;
}

export function defaultProps(partial?: Partial<ObjectProps>): ObjectProps {
  const base: ObjectProps = {
    opacity: 1,
    color: '#ffffff',
    frame: { x: 80, y: 40, w: 80, h: 55 },
    scale: { x: 1, y: 1 },
    translation: { x: 0, y: 0 },
    rotation: { anchorX: 0.5, anchorY: 0.5, angle: 0 },
    transform3D: { anchorX: 0.5, anchorY: 0.5, pivotX: 0, pivotY: 0, angle: 0 },
    appear: { type: 'fadeScale', duration: 0.25, curve: 'easeOut' },
    disappear: { type: 'fadeScale', duration: 0.25, curve: 'easeIn' },
    lookWeight: 0,
    flipH: false,
    flipV: false,
    cornerRadius: 0,
    fill: true,
    strokeWidth: 0,
  };
  if (!partial) return base;
  return {
    ...base,
    ...partial,
    frame: { ...base.frame, ...(partial.frame || {}) },
    scale: { ...base.scale, ...(partial.scale || {}) },
    translation: { ...base.translation, ...(partial.translation || {}) },
    rotation: { ...base.rotation, ...(partial.rotation || {}) },
    transform3D: { ...base.transform3D, ...(partial.transform3D || {}) },
    appear: { ...base.appear, ...(partial.appear || {}) },
    disappear: { ...base.disappear, ...(partial.disappear || {}) },
  };
}

export function uid(prefix = 'id'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function parseScene(json: string): Scene {
  const data = JSON.parse(json) as Scene;
  if (!data || data.version !== 1 || !Array.isArray(data.states)) {
    throw new Error('无效的 .lark 工程文件');
  }
  if (!data.canvas?.w || !data.canvas?.h) {
    data.canvas = { w: 240, h: 135 };
  }
  if (!data.look) data.look = { x: 0, y: 0 };
  if (!data.activeStateId && data.states[0]) data.activeStateId = data.states[0].id;
  for (const st of data.states) {
    for (const o of st.objects || []) {
      if (!o.props) continue;
      if (o.props.cornerRadius == null) o.props.cornerRadius = 0;
      if (o.props.fill == null) o.props.fill = true;
      if (o.props.strokeWidth == null) o.props.strokeWidth = 0;
    }
  }
  return data;
}

export function stringifyScene(scene: Scene): string {
  return JSON.stringify(scene, null, 2);
}

export function cloneScene(scene: Scene): Scene {
  return JSON.parse(JSON.stringify(scene)) as Scene;
}

export function getActiveState(scene: Scene): LarkState | undefined {
  return scene.states.find((s) => s.id === scene.activeStateId) || scene.states[0];
}

export function getPropValue(obj: LarkObject, prop: AnimatableProp): number | string {
  if (prop === 'path') {
    return JSON.stringify(obj.path || []);
  }
  const parts = prop.split('.');
  let cur: unknown = obj.props;
  for (const p of parts) {
    if (cur == null || typeof cur !== 'object') return 0;
    cur = (cur as Record<string, unknown>)[p];
  }
  return cur as number | string;
}

export function setPropValue(obj: LarkObject, prop: AnimatableProp, value: number | string): void {
  if (prop === 'path') {
    try {
      const pts = typeof value === 'string' ? JSON.parse(value) : value;
      if (Array.isArray(pts)) {
        obj.type = 'path';
        obj.path = pts;
      }
    } catch {
      /* ignore bad path json */
    }
    return;
  }
  const parts = prop.split('.');
  let cur: Record<string, unknown> = obj.props as unknown as Record<string, unknown>;
  for (let i = 0; i < parts.length - 1; i++) {
    cur = cur[parts[i]] as Record<string, unknown>;
  }
  cur[parts[parts.length - 1]] = value;
}
