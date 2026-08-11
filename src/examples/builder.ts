import {
  AnimatableProp,
  EaseCurve,
  LarkObject,
  LarkState,
  ObjType,
  ObjectProps,
  PathPoint,
  Scene,
  Track,
  defaultProps,
  formatBezier,
  uid,
} from '../model/schema';
import { encodePath, shapeToPath } from '../runtime/pathMorph';

/** [time, value] or [time, value, curve] */
export type KF = [number, number | string] | [number, number | string, EaseCurve];

export const CANVAS = { w: 240, h: 135 };

export const BOUNCE = formatBezier(0.34, 1.56, 0.64, 1);
export const SNAP = formatBezier(0.22, 1, 0.36, 1);
export const ANTICIPATE = formatBezier(0.36, 0, 0.66, -0.56);

export interface ObjSpec {
  name: string;
  type: ObjType;
  x: number;
  y: number;
  w: number;
  h: number;
  props?: Partial<ObjectProps>;
  /** bake the shape into an editable path (required for path morph tracks) */
  asPath?: boolean;
}

export function makeObject(spec: ObjSpec): LarkObject {
  const o: LarkObject = {
    id: uid('obj'),
    name: spec.name,
    type: spec.type,
    props: defaultProps({
      frame: { x: spec.x, y: spec.y, w: spec.w, h: spec.h },
      lookWeight: spec.name.startsWith('eye_') || spec.name.startsWith('pupil_') ? 1 : 0,
      ...spec.props,
    }),
  };
  if (spec.asPath) {
    o.type = 'path';
    o.path = shapeToPath(spec.type);
  }
  return o;
}

export function track(
  objectId: string,
  prop: AnimatableProp,
  keys: KF[],
  fallback: EaseCurve = 'easeInOut',
): Track {
  return {
    objectId,
    prop,
    keyframes: keys.map(([t, value, curve]) => ({ t, value, curve: curve ?? fallback })),
  };
}

export interface SceneSpec {
  name: string;
  stateName: string;
  duration: number;
  objects: ObjSpec[];
  /** receives objects by name so tracks don't need to juggle generated ids */
  tracks: (byName: Record<string, LarkObject>) => Track[];
  transition?: number;
}

export function buildScene(spec: SceneSpec): Scene {
  const objects = spec.objects.map(makeObject);
  const byName: Record<string, LarkObject> = {};
  for (const o of objects) byName[o.name] = o;

  const state: LarkState = {
    id: uid('state'),
    name: spec.stateName,
    duration: spec.duration,
    transition: { duration: spec.transition ?? 0.35, curve: 'easeInOut' },
    objects,
    tracks: spec.tracks(byName),
  };

  return {
    version: 1,
    name: spec.name,
    canvas: { ...CANVAS },
    look: { x: 0, y: 0 },
    activeStateId: state.id,
    states: [state],
  };
}

/** standard eye pair, mirrored about the canvas center */
export function eyes(w = 54, h = 54, y = 38, type: ObjType = 'ellipse', asPath = false): ObjSpec[] {
  const gap = 30;
  const left = CANVAS.w / 2 - gap / 2 - w;
  return [
    { name: 'eye_l', type, x: left, y, w, h, asPath },
    { name: 'eye_r', type, x: CANVAS.w / 2 + gap / 2, y, w, h, asPath },
  ];
}

/** pupils sized relative to the eyes, centred inside them */
export function pupils(size = 20, eyeW = 54, eyeH = 54, eyeY = 38): ObjSpec[] {
  const gap = 30;
  const leftEye = CANVAS.w / 2 - gap / 2 - eyeW;
  const cy = eyeY + eyeH / 2 - size / 2;
  return [
    { name: 'pupil_l', type: 'ellipse', x: leftEye + eyeW / 2 - size / 2, y: cy, w: size, h: size, props: { color: '#000000' } },
    { name: 'pupil_r', type: 'ellipse', x: CANVAS.w / 2 + gap / 2 + eyeW / 2 - size / 2, y: cy, w: size, h: size, props: { color: '#000000' } },
  ];
}

/**
 * A path-morph track. Values are shape names or explicit point lists; lerpPath
 * matches point counts automatically, so shapes need not agree in resolution.
 */
export type MorphKey =
  | [number, ObjType | PathPoint[]]
  | [number, ObjType | PathPoint[], EaseCurve];

export function morph(objectId: string, keys: MorphKey[], curve: EaseCurve = 'easeInOut'): Track {
  return {
    objectId,
    prop: 'path',
    keyframes: keys.map(([t, shape, keyCurve]) => ({
      t,
      value: encodePath(Array.isArray(shape) ? shape : shapeToPath(shape)),
      curve: keyCurve ?? curve,
    })),
  };
}

/** repeat a two-value oscillation across `cycles` periods over `duration` */
export function oscillate(duration: number, cycles: number, lo: number, hi: number): KF[] {
  const keys: KF[] = [];
  const step = duration / (cycles * 2);
  for (let i = 0; i <= cycles * 2; i++) {
    keys.push([Number((i * step).toFixed(3)), i % 2 === 0 ? lo : hi]);
  }
  return keys;
}
