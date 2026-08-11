import {
  AnimatableProp,
  EaseCurve,
  Keyframe,
  LarkObject,
  LarkState,
  ObjectProps,
  PathPoint,
  Scene,
  Track,
  Vec2,
  cloneScene,
  defaultProps,
  getPropValue,
  parseBezier,
  setPropValue,
} from '../model/schema';
import { decodePath, encodePath, isPathJson, lerpPath } from './pathMorph';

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

function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(full.slice(0, 6), 16);
  if (Number.isNaN(n)) return [255, 255, 255];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const c = (v: number) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}

function lerpColor(a: string, b: string, t: number): string {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  return rgbToHex(lerpNum(ar, br, t), lerpNum(ag, bg, t), lerpNum(ab, bb, t));
}

export function sampleTrack(track: Track, time: number): number | string | undefined {
  const kfs = [...track.keyframes].sort((a, b) => a.t - b.t);
  if (!kfs.length) return undefined;
  if (time <= kfs[0].t) return kfs[0].value;
  if (time >= kfs[kfs.length - 1].t) return kfs[kfs.length - 1].value;
  for (let i = 0; i < kfs.length - 1; i++) {
    const a = kfs[i];
    const b = kfs[i + 1];
    if (time >= a.t && time <= b.t) {
      const u = ease((time - a.t) / Math.max(1e-6, b.t - a.t), a.curve);
      if (track.prop === 'path' || (isPathJson(a.value) && isPathJson(b.value))) {
        const pa = decodePath(a.value);
        const pb = decodePath(b.value);
        if (pa && pb) return encodePath(lerpPath(pa, pb, u));
      }
      if (typeof a.value === 'string' || typeof b.value === 'string') {
        if (String(a.value).startsWith('#') || String(b.value).startsWith('#')) {
          return lerpColor(String(a.value), String(b.value), u);
        }
        // 非颜色字符串：切到后半段用目标值
        return u < 0.5 ? a.value : b.value;
      }
      return lerpNum(Number(a.value), Number(b.value), u);
    }
  }
  return kfs[kfs.length - 1].value;
}

export function applyTracks(obj: LarkObject, tracks: Track[], time: number): LarkObject {
  const next = JSON.parse(JSON.stringify(obj)) as LarkObject;
  for (const track of tracks) {
    if (track.objectId !== obj.id) continue;
    const v = sampleTrack(track, time);
    if (v === undefined) continue;
    if (track.prop === 'path') {
      const pts = decodePath(v);
      if (pts) {
        next.type = 'path';
        next.path = pts;
      }
      continue;
    }
    setPropValue(next, track.prop, v);
  }
  return next;
}

function lerpProps(a: ObjectProps, b: ObjectProps, t: number): ObjectProps {
  return {
    ...b,
    opacity: lerpNum(a.opacity, b.opacity, t),
    color: lerpColor(a.color, b.color, t),
    frame: {
      x: lerpNum(a.frame.x, b.frame.x, t),
      y: lerpNum(a.frame.y, b.frame.y, t),
      w: lerpNum(a.frame.w, b.frame.w, t),
      h: lerpNum(a.frame.h, b.frame.h, t),
    },
    scale: { x: lerpNum(a.scale.x, b.scale.x, t), y: lerpNum(a.scale.y, b.scale.y, t) },
    translation: {
      x: lerpNum(a.translation.x, b.translation.x, t),
      y: lerpNum(a.translation.y, b.translation.y, t),
    },
    rotation: {
      ...b.rotation,
      angle: lerpNum(a.rotation.angle, b.rotation.angle, t),
      anchorX: lerpNum(a.rotation.anchorX, b.rotation.anchorX, t),
      anchorY: lerpNum(a.rotation.anchorY, b.rotation.anchorY, t),
    },
    transform3D: {
      ...b.transform3D,
      angle: lerpNum(a.transform3D.angle, b.transform3D.angle, t),
      pivotX: lerpNum(a.transform3D.pivotX, b.transform3D.pivotX, t),
      pivotY: lerpNum(a.transform3D.pivotY, b.transform3D.pivotY, t),
      anchorX: lerpNum(a.transform3D.anchorX, b.transform3D.anchorX, t),
      anchorY: lerpNum(a.transform3D.anchorY, b.transform3D.anchorY, t),
    },
    lookWeight: lerpNum(a.lookWeight, b.lookWeight, t),
    flipH: t < 0.5 ? a.flipH : b.flipH,
    flipV: t < 0.5 ? a.flipV : b.flipV,
    appear: b.appear,
    disappear: b.disappear,
  };
}

function appearFactor(kind: 'appear' | 'disappear', props: ObjectProps, t: number): { opacity: number; scale: Vec2 } {
  const cfg = kind === 'appear' ? props.appear : props.disappear;
  if (cfg.type === 'none') {
    return { opacity: kind === 'appear' ? (t >= 1 ? 1 : 0) : t >= 1 ? 0 : 1, scale: { x: 1, y: 1 } };
  }
  const u = ease(t, cfg.curve);
  const fade = cfg.type === 'fade' || cfg.type === 'fadeScale';
  const scale = cfg.type === 'scale' || cfg.type === 'fadeScale';
  if (kind === 'appear') {
    return {
      opacity: fade ? u : 1,
      scale: scale ? { x: u, y: u } : { x: 1, y: 1 },
    };
  }
  return {
    opacity: fade ? 1 - u : 1,
    scale: scale ? { x: 1 - u, y: 1 - u } : { x: 1, y: 1 },
  };
}

export interface ResolvedObject {
  object: LarkObject;
  /** extra multipliers from appear/disappear */
  opacityMul: number;
  scaleMul: Vec2;
}

export interface TransitionState {
  from: LarkState;
  to: LarkState;
  /** 0..1 */
  progress: number;
  duration: number;
  curve: EaseCurve;
}

export function resolveObjects(
  state: LarkState,
  time: number,
  look: Vec2,
  transition?: TransitionState | null,
): ResolvedObject[] {
  if (!transition || transition.progress >= 1) {
    return state.objects
      .filter((obj) => !obj.hidden)
      .map((obj) => {
        const animated = applyTracks(obj, state.tracks, time % Math.max(0.001, state.duration));
        const withLook = applyLook(animated, look);
        return { object: withLook, opacityMul: 1, scaleMul: { x: 1, y: 1 } };
      });
  }

  const t = ease(transition.progress, transition.curve);
  const fromTime = time % Math.max(0.001, transition.from.duration);
  const toTime = time % Math.max(0.001, transition.to.duration);
  const fromByName = new Map(
    transition.from.objects.filter((o) => !o.hidden).map((o) => [o.name, applyTracks(o, transition.from.tracks, fromTime)]),
  );
  const toByName = new Map(
    transition.to.objects.filter((o) => !o.hidden).map((o) => [o.name, applyTracks(o, transition.to.tracks, toTime)]),
  );
  const names = new Set([...fromByName.keys(), ...toByName.keys()]);
  const out: ResolvedObject[] = [];

  for (const name of names) {
    const a = fromByName.get(name);
    const b = toByName.get(name);
    if (a && b) {
      let path = b.path || a.path;
      if (a.path?.length && b.path?.length) {
        path = lerpPath(a.path, b.path, t);
      }
      const merged: LarkObject = {
        ...b,
        id: b.id,
        name,
        type: a.path || b.path ? 'path' : b.type,
        path,
        props: lerpProps(a.props, b.props, t),
      };
      out.push({ object: applyLook(merged, look), opacityMul: 1, scaleMul: { x: 1, y: 1 } });
    } else if (b && !a) {
      const dur = Math.max(1e-3, b.props.appear.duration);
      const localT = Math.min(1, (t * transition.duration) / dur);
      const f = appearFactor('appear', b.props, localT);
      out.push({ object: applyLook(b, look), opacityMul: f.opacity, scaleMul: f.scale });
    } else if (a && !b) {
      const dur = Math.max(1e-3, a.props.disappear.duration);
      const localT = Math.min(1, (t * transition.duration) / dur);
      const f = appearFactor('disappear', a.props, localT);
      out.push({ object: applyLook(a, look), opacityMul: f.opacity, scaleMul: f.scale });
    }
  }
  return out;
}

export function applyLook(obj: LarkObject, look: Vec2): LarkObject {
  const w = obj.props.lookWeight;
  if (!w) return obj;
  const next = JSON.parse(JSON.stringify(obj)) as LarkObject;
  const max = 12;
  next.props.translation.x += look.x * max * w;
  next.props.translation.y += look.y * max * w;
  return next;
}

export function findState(scene: Scene, id: string): LarkState | undefined {
  return scene.states.find((s) => s.id === id);
}

export function addKeyframeAt(
  state: LarkState,
  objectId: string,
  prop: AnimatableProp,
  t: number,
  value: number | string,
  curve: EaseCurve = 'easeInOut',
): LarkState {
  const next = JSON.parse(JSON.stringify(state)) as LarkState;
  let track = next.tracks.find((tr) => tr.objectId === objectId && tr.prop === prop);
  if (!track) {
    track = { objectId, prop, keyframes: [] };
    next.tracks.push(track);
  }
  const existing = track.keyframes.find((k) => Math.abs(k.t - t) < 0.001);
  if (existing) {
    existing.value = value;
    existing.curve = curve;
  } else {
    track.keyframes.push({ t, value, curve });
    track.keyframes.sort((a, b) => a.t - b.t);
  }
  return next;
}

export function copyTrackToObject(state: LarkState, fromObjectId: string, prop: AnimatableProp, toObjectId: string): LarkState {
  const next = JSON.parse(JSON.stringify(state)) as LarkState;
  const src = next.tracks.find((tr) => tr.objectId === fromObjectId && tr.prop === prop);
  if (!src) return next;
  next.tracks = next.tracks.filter((tr) => !(tr.objectId === toObjectId && tr.prop === prop));
  next.tracks.push({
    objectId: toObjectId,
    prop,
    keyframes: src.keyframes.map((k) => ({ ...k })),
  });
  return next;
}

/** 复制源物体全部属性轨道（所有关键帧）到目标物体，覆盖同名属性轨道 */
export function copyAllTracksToObject(
  state: LarkState,
  fromObjectId: string,
  toObjectId: string,
): LarkState {
  if (fromObjectId === toObjectId) return state;
  const next = JSON.parse(JSON.stringify(state)) as LarkState;
  const srcTracks = next.tracks.filter((tr) => tr.objectId === fromObjectId);
  if (!srcTracks.length) return next;

  const props = new Set(srcTracks.map((tr) => tr.prop));
  next.tracks = next.tracks.filter((tr) => !(tr.objectId === toObjectId && props.has(tr.prop)));
  for (const src of srcTracks) {
    next.tracks.push({
      objectId: toObjectId,
      prop: src.prop,
      keyframes: src.keyframes.map((k) => ({ ...k })),
    });
  }
  return next;
}

export function deleteKeyframeAt(
  state: LarkState,
  objectId: string,
  prop: AnimatableProp | string,
  index: number,
): LarkState {
  const next = JSON.parse(JSON.stringify(state)) as LarkState;
  const track = next.tracks.find((tr) => tr.objectId === objectId && tr.prop === prop);
  if (!track || index < 0 || index >= track.keyframes.length) return next;
  track.keyframes.splice(index, 1);
  if (!track.keyframes.length) {
    next.tracks = next.tracks.filter((tr) => tr !== track);
  }
  return next;
}

export function deleteKeyframeNear(
  state: LarkState,
  objectId: string,
  prop: AnimatableProp,
  t: number,
  eps = 0.02,
): LarkState {
  const next = JSON.parse(JSON.stringify(state)) as LarkState;
  const track = next.tracks.find((tr) => tr.objectId === objectId && tr.prop === prop);
  if (!track) return next;
  track.keyframes = track.keyframes.filter((k) => Math.abs(k.t - t) >= eps);
  if (!track.keyframes.length) {
    next.tracks = next.tracks.filter((tr) => !(tr.objectId === objectId && tr.prop === prop));
  }
  return next;
}

export function moveKeyframe(
  state: LarkState,
  objectId: string,
  prop: string,
  index: number,
  newT: number,
): { state: LarkState; index: number } {
  const next = JSON.parse(JSON.stringify(state)) as LarkState;
  const track = next.tracks.find((tr) => tr.objectId === objectId && tr.prop === prop);
  if (!track || !track.keyframes[index]) return { state: next, index };
  track.keyframes[index].t = Math.max(0, newT);
  const marker = track.keyframes[index];
  track.keyframes.sort((a, b) => a.t - b.t);
  const newIndex = track.keyframes.indexOf(marker);
  return { state: next, index: newIndex < 0 ? index : newIndex };
}

export function updateKeyframe(
  state: LarkState,
  objectId: string,
  prop: string,
  index: number,
  patch: Partial<{ t: number; value: number | string; curve: EaseCurve }>,
): { state: LarkState; index: number } {
  const next = JSON.parse(JSON.stringify(state)) as LarkState;
  const track = next.tracks.find((tr) => tr.objectId === objectId && tr.prop === prop);
  if (!track || !track.keyframes[index]) return { state: next, index };
  Object.assign(track.keyframes[index], patch);
  if (patch.t != null) {
    track.keyframes[index].t = Math.max(0, Number(patch.t));
  }
  const marker = track.keyframes[index];
  track.keyframes.sort((a, b) => a.t - b.t);
  const newIndex = track.keyframes.indexOf(marker);
  return { state: next, index: newIndex < 0 ? index : newIndex };
}

export { cloneScene, defaultProps, getPropValue };
