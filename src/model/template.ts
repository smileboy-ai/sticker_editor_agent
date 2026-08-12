import {
  AnimatableProp,
  EaseCurve,
  LarkObject,
  LarkState,
  ObjType,
  Scene,
  Track,
  defaultProps,
  uid,
} from './schema';
import { SHAPE_PRESETS, encodePath, getShapeDef, shapeToPath } from '../runtime/pathMorph';

/** Names an author or AI is likely to reach for that aren't in the registry. */
const SHAPE_SYNONYMS: Record<string, ObjType> = {
  circle: 'ellipse',
  oval: 'ellipse',
  dot: 'ellipse',
  round: 'ellipse',
  square: 'rect',
  box: 'rect',
  rectangle: 'rect',
  capsule: 'pill',
  stadium: 'pill',
  blob: 'ellipse',
  droplet: 'teardrop',
  tear: 'teardrop',
  lightning: 'bolt',
  flash: 'bolt',
  moon: 'crescent',
  halfcircle: 'semicircle',
  semi: 'semicircle',
  curve: 'arc',
  line: 'rect',
  bar: 'rect',
  plus: 'cross',
  x: 'cross',
  sparkle: 'burst',
  hexagon6: 'hexagon',
  free: 'path',
  custom: 'path',
};

/**
 * Human-writable template format.
 *
 * A `.lark` file is the machine format: complete, id-bearing, nothing omitted —
 * a single object costs ~45 lines of mostly default values. This format is the
 * opposite: reference objects by name, omit anything at its default, and write
 * keyframes as [time, value] tuples. The same scene shrinks from ~350 lines to
 * ~20, which makes hand-authoring and code review practical.
 *
 * Templates expand into a normal Scene, so nothing downstream needs to know
 * they existed.
 */

export const TEMPLATE_FORMAT = 'lark-template';
export const TEMPLATE_VERSION = 1;

/** [time, value] or [time, value, curve] */
export type TemplateKey = [number, number | string] | [number, number | string, EaseCurve];

export interface TemplateObject {
  name: string;
  /** any shape from SHAPE_PRESETS; defaults to 'ellipse' */
  shape?: ObjType;
  /** [x, y] top-left in canvas units */
  at: [number, number];
  /** [w, h] */
  size: [number, number];
  color?: string;
  opacity?: number;
  /** bake the shape into an editable path (required for `prop: "path"` tracks) */
  path?: boolean;
  rotate?: number;
  flipH?: boolean;
  flipV?: boolean;
  /** 0 = ignore LOOK, 1 = follow fully. Defaults to 1 for names starting eye_ / pupil_ / glint_ */
  look?: number;
  hidden?: boolean;
}

export interface TemplateTrack {
  /** object name, or a list of names to apply the same track to each */
  on: string | string[];
  prop: AnimatableProp;
  /** default curve for keys that don't specify one */
  curve?: EaseCurve;
  keys: TemplateKey[];
}

export interface Template {
  format?: string;
  version?: number;
  name: string;
  /** defaults to 256x128 (twice the device's 128x64, so export is a clean 2:1) */
  canvas?: { w: number; h: number };
  /** one entry per state; a single-state template may use the flat form below */
  states?: TemplateState[];
  /* ---- flat single-state shorthand ---- */
  stateName?: string;
  duration?: number;
  objects?: TemplateObject[];
  tracks?: TemplateTrack[];
}

export interface TemplateState {
  name: string;
  duration: number;
  transition?: number;
  objects: TemplateObject[];
  tracks: TemplateTrack[];
}

export class TemplateError extends Error {
  constructor(message: string, readonly where?: string) {
    super(where ? `${where}: ${message}` : message);
    this.name = 'TemplateError';
  }
}

const ANIMATABLE: AnimatableProp[] = [
  'opacity',
  'color',
  'frame.x',
  'frame.y',
  'frame.w',
  'frame.h',
  'scale.x',
  'scale.y',
  'translation.x',
  'translation.y',
  'rotation.angle',
  'transform3D.angle',
  'transform3D.pivotX',
  'transform3D.pivotY',
  'path',
];

function num(v: unknown, where: string): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) {
    throw new TemplateError(`需要一个有限数字，实际是 ${JSON.stringify(v)}`, where);
  }
  return v;
}

function buildObject(spec: TemplateObject, where: string): LarkObject {
  if (!spec || typeof spec.name !== 'string' || !spec.name) {
    throw new TemplateError('缺少 name', where);
  }
  if (!Array.isArray(spec.at) || spec.at.length !== 2) {
    throw new TemplateError('at 必须是 [x, y]', `${where} "${spec.name}"`);
  }
  if (!Array.isArray(spec.size) || spec.size.length !== 2) {
    throw new TemplateError('size 必须是 [w, h]', `${where} "${spec.name}"`);
  }
  const w = num(spec.size[0], `${where} "${spec.name}".size[0]`);
  const h = num(spec.size[1], `${where} "${spec.name}".size[1]`);
  if (w <= 0 || h <= 0) {
    throw new TemplateError(`尺寸必须为正，实际 ${w}x${h}`, `${where} "${spec.name}"`);
  }

  // An unknown shape used to fall through shapeToPath() to the default free
  // path — the object silently rendered as a diamond with no warning at all.
  const type: ObjType = spec.shape ?? 'ellipse';
  if (spec.shape && !getShapeDef(spec.shape)) {
    const known = SHAPE_PRESETS.map((s) => s.type);
    const guess = SHAPE_SYNONYMS[String(spec.shape).toLowerCase()];
    throw new TemplateError(
      `未知形状 "${spec.shape}"` +
        (guess ? `，你是想用 "${guess}" 吗？` : '') +
        `\n可用形状: ${known.join(', ')}`,
      `${where} "${spec.name}"`,
    );
  }
  const autoLook = /^(eye|pupil|glint)_/.test(spec.name) ? 1 : 0;

  const o: LarkObject = {
    id: uid('obj'),
    name: spec.name,
    type,
    props: defaultProps({
      frame: {
        x: num(spec.at[0], `${where} "${spec.name}".at[0]`),
        y: num(spec.at[1], `${where} "${spec.name}".at[1]`),
        w,
        h,
      },
      color: spec.color ?? '#ffffff',
      opacity: spec.opacity ?? 1,
      flipH: spec.flipH ?? false,
      flipV: spec.flipV ?? false,
      lookWeight: spec.look ?? autoLook,
      ...(spec.rotate ? { rotation: { anchorX: 0.5, anchorY: 0.5, angle: spec.rotate } } : {}),
    }),
  };
  if (spec.hidden) o.hidden = true;
  if (spec.path) {
    o.type = 'path';
    o.path = shapeToPath(type);
  }
  return o;
}

/**
 * One-to-one shorthands only.
 *
 * An earlier version also expanded `scale` into `scale.x` + `scale.y`. That was
 * a mistake: an author who writes `scale` for the overall bounce *and* `scale.x`
 * for an extra horizontal stretch then collides with themselves, and the failure
 * is harder to understand than simply being told the property does not exist.
 * Rejecting one-to-many shorthands pushes the author to write both axes
 * explicitly, which cannot collide.
 */
const PROP_ALIASES: Record<string, AnimatableProp> = {
  rotation: 'rotation.angle',
  rotate: 'rotation.angle',
  angle: 'rotation.angle',
  alpha: 'opacity',
  x: 'frame.x',
  y: 'frame.y',
  w: 'frame.w',
  h: 'frame.h',
  width: 'frame.w',
  height: 'frame.h',
};

/** props that look singular but address two axes — must be written out */
const SPLIT_HINTS: Record<string, [AnimatableProp, AnimatableProp]> = {
  scale: ['scale.x', 'scale.y'],
  translation: ['translation.x', 'translation.y'],
  translate: ['translation.x', 'translation.y'],
  position: ['frame.x', 'frame.y'],
  size: ['frame.w', 'frame.h'],
};

function resolveProps(prop: string, at: string): AnimatableProp[] {
  if (ANIMATABLE.includes(prop as AnimatableProp)) return [prop as AnimatableProp];

  const alias = PROP_ALIASES[prop];
  if (alias) return [alias];

  const split = SPLIT_HINTS[prop];
  if (split) {
    throw new TemplateError(
      `没有 "${prop}" 这个属性，它对应两个轴。请拆成两条轨道：${split[0]} 和 ${split[1]}\n` +
        `（想等比变化就让两条 keys 内容相同；想只动一个轴就只写那一条。` +
        `不要既写 "${prop}" 又写 "${split[0]}"，那会互相覆盖）`,
      at,
    );
  }

  throw new TemplateError(
    `prop "${prop}" 不可动画。可用: ${ANIMATABLE.join(', ')}`,
    at,
  );
}

function buildTracks(
  specs: TemplateTrack[],
  byName: Map<string, LarkObject>,
  duration: number,
  where: string,
): Track[] {
  const out: Track[] = [];
  // one track per (object, prop): duplicates would fight over the same value
  const claimed = new Map<string, string>();

  specs.forEach((spec, i) => {
    const at = `${where}[${i}]`;
    if (!spec || spec.on == null) throw new TemplateError('缺少 on（目标物体名）', at);
    const props = resolveProps(spec.prop as string, at);
    if (!Array.isArray(spec.keys) || spec.keys.length < 2) {
      throw new TemplateError(
        `keys 至少需要 2 个关键帧，否则不会产生任何动画（当前 ${spec.keys?.length ?? 0} 个）`,
        at,
      );
    }

    const targets = Array.isArray(spec.on) ? spec.on : [spec.on];
    for (const name of targets) {
      const obj = byName.get(name);
      if (!obj) {
        throw new TemplateError(
          `找不到物体 "${name}"。已定义: ${[...byName.keys()].join(', ') || '(无)'}`,
          at,
        );
      }
      let last = -Infinity;
      const keyframes = spec.keys.map((k, ki) => {
        if (!Array.isArray(k) || k.length < 2) {
          throw new TemplateError(`keys[${ki}] 必须是 [时间, 数值] 或 [时间, 数值, 曲线]`, at);
        }
        const t = num(k[0], `${at}.keys[${ki}][0]`);
        if (t < 0 || t > duration + 1e-9) {
          throw new TemplateError(`keys[${ki}] 时间 ${t} 超出 0..${duration}`, at);
        }
        if (t <= last) {
          throw new TemplateError(`keys[${ki}] 时间 ${t} 未严格递增（上一个是 ${last}）`, at);
        }
        last = t;
        let value = k[1];
        // convenience: a path track may name a shape instead of embedding points
        if (props[0] === 'path' && typeof value === 'string' && !value.startsWith('[')) {
          value = encodePath(shapeToPath(value as ObjType));
        }
        return { t, value, curve: (k[2] as EaseCurve) ?? spec.curve ?? 'easeInOut' };
      });

      for (const prop of props) {
        const key = `${name}::${prop}`;
        const prev = claimed.get(key);
        if (prev) {
          throw new TemplateError(
            `"${name}" 的 ${prop} 被两条轨道同时控制（另一条在 ${prev}）。` +
              `合并成一条，否则后者会覆盖前者` +
              (props.length > 1 ? `\n（注意 "${spec.prop}" 会展开为 ${props.join(' + ')}）` : ''),
            at,
          );
        }
        claimed.set(key, at);
        out.push({ objectId: obj.id, prop, keyframes: keyframes.map((k) => ({ ...k })) });
      }
    }
  });
  return out;
}

function buildState(spec: TemplateState, index: number): LarkState {
  const where = `states[${index}]`;
  if (!Array.isArray(spec.objects) || !spec.objects.length) {
    throw new TemplateError('objects 不能为空', where);
  }
  const duration = num(spec.duration, `${where}.duration`);
  if (duration <= 0) throw new TemplateError('duration 必须大于 0', where);

  const objects = spec.objects.map((o, i) => buildObject(o, `${where}.objects[${i}]`));
  const byName = new Map<string, LarkObject>();
  for (const o of objects) {
    if (byName.has(o.name)) throw new TemplateError(`物体名重复: "${o.name}"`, where);
    byName.set(o.name, o);
  }

  return {
    id: uid('state'),
    name: spec.name || `状态 ${index + 1}`,
    duration,
    transition: { duration: spec.transition ?? 0.35, curve: 'easeInOut' },
    objects,
    tracks: buildTracks(spec.tracks ?? [], byName, duration, `${where}.tracks`),
  };
}

/** Expand a template into a full Scene. Throws TemplateError with a path on any problem. */
export function expandTemplate(input: unknown): Scene {
  if (!input || typeof input !== 'object') throw new TemplateError('模板必须是一个 JSON 对象');
  const t = input as Template;

  if (t.format && t.format !== TEMPLATE_FORMAT) {
    throw new TemplateError(`format 应为 "${TEMPLATE_FORMAT}"，实际 "${t.format}"`);
  }
  if (t.version && t.version > TEMPLATE_VERSION) {
    throw new TemplateError(`模板版本 ${t.version} 高于本程序支持的 ${TEMPLATE_VERSION}，请更新编辑器`);
  }
  if (typeof t.name !== 'string' || !t.name) throw new TemplateError('缺少顶层 name');

  // accept both the multi-state form and the flat single-state shorthand
  let states = t.states;
  if (!states || !states.length) {
    if (!t.objects) {
      throw new TemplateError('需要 states 数组，或平铺写法的 objects / tracks / duration');
    }
    states = [
      {
        name: t.stateName ?? t.name,
        duration: t.duration ?? 2,
        objects: t.objects,
        tracks: t.tracks ?? [],
      },
    ];
  }

  const built = states.map(buildState);
  const canvas = t.canvas ?? { w: 256, h: 128 };
  if (!(canvas.w > 0 && canvas.h > 0)) throw new TemplateError('canvas 尺寸必须为正');

  return {
    version: 1,
    name: t.name,
    canvas: { w: Math.round(canvas.w), h: Math.round(canvas.h) },
    look: { x: 0, y: 0 },
    activeStateId: built[0].id,
    states: built,
  };
}

/* ============================================================
   Scene -> Template (so you can edit visually, then hand-tune)
   ============================================================ */

const DEFAULTS = defaultProps();

function extractObject(o: LarkObject): TemplateObject {
  const p = o.props;
  const spec: TemplateObject = {
    name: o.name,
    at: [round(p.frame.x), round(p.frame.y)],
    size: [round(p.frame.w), round(p.frame.h)],
  };
  // only emit what differs from the defaults — that is the whole point
  const baseType = o.path?.length ? undefined : o.type;
  if (baseType && baseType !== 'ellipse') spec.shape = baseType;
  if (o.path?.length) {
    spec.shape = o.type === 'path' ? 'path' : o.type;
    spec.path = true;
  }
  if (p.color !== DEFAULTS.color) spec.color = p.color;
  if (p.opacity !== DEFAULTS.opacity) spec.opacity = roundTo(p.opacity, 3);
  if (p.rotation.angle) spec.rotate = roundTo(p.rotation.angle, 2);
  if (p.flipH) spec.flipH = true;
  if (p.flipV) spec.flipV = true;
  const autoLook = /^(eye|pupil|glint)_/.test(o.name) ? 1 : 0;
  if (p.lookWeight !== autoLook) spec.look = roundTo(p.lookWeight, 2);
  if (o.hidden) spec.hidden = true;
  return spec;
}

function round(n: number) {
  return Math.round(n);
}

function roundTo(n: number, digits: number) {
  const f = 10 ** digits;
  return Math.round(n * f) / f;
}

/** Convert a Scene back into a template. Lossy for ids and appear/disappear tuning. */
export function sceneToTemplate(scene: Scene): Template {
  const states: TemplateState[] = scene.states.map((st) => {
    const nameById = new Map(st.objects.map((o) => [o.id, o.name]));
    const tracks: TemplateTrack[] = [];
    for (const t of st.tracks) {
      const on = nameById.get(t.objectId);
      if (!on || !t.keyframes.length) continue;
      // collapse a uniform curve into the track-level default
      const curves = new Set(t.keyframes.map((k) => k.curve));
      const common = curves.size === 1 ? [...curves][0] : undefined;
      tracks.push({
        on,
        prop: t.prop,
        ...(common && common !== 'easeInOut' ? { curve: common } : {}),
        // Time needs 4 decimals, not 3: instant jumps are authored as adjacent
        // timestamps like 0.5 / 0.5001, and rounding to 3 collapses them into a
        // duplicate, which the loader then rejects as non-increasing.
        keys: t.keyframes.map((k) => {
          const base: TemplateKey = [roundTo(k.t, 4), typeof k.value === 'number' ? roundTo(k.value, 4) : k.value];
          return (common ? base : ([...base, k.curve] as TemplateKey));
        }),
      });
    }
    return {
      name: st.name,
      duration: roundTo(st.duration, 3),
      ...(st.transition.duration !== 0.35 ? { transition: roundTo(st.transition.duration, 3) } : {}),
      objects: st.objects.map(extractObject),
      tracks,
    };
  });

  const flat = states.length === 1;
  return {
    format: TEMPLATE_FORMAT,
    version: TEMPLATE_VERSION,
    name: scene.name,
    canvas: { ...scene.canvas },
    ...(flat
      ? {
          stateName: states[0].name,
          duration: states[0].duration,
          objects: states[0].objects,
          tracks: states[0].tracks,
        }
      : { states }),
  };
}

/** Pretty-print with keyframe tuples kept on one line each, so it stays readable. */
export function stringifyTemplate(t: Template): string {
  const json = JSON.stringify(t, null, 2);
  // collapse [\n  0,\n  1\n] style tuples back onto a single line
  return json.replace(/\[\s+((?:-?[\d.]+|"[^"]*")(?:,\s+(?:-?[\d.]+|"[^"]*"))*)\s+\]/g, (_m, inner) =>
    '[' + String(inner).replace(/,\s+/g, ', ') + ']',
  );
}
