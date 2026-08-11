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

export const CANVAS = { w: 256, h: 128 };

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
export function eyes(w = 58, h = 51, y = 36, type: ObjType = 'ellipse', asPath = false): ObjSpec[] {
  const gap = 32;
  const left = CANVAS.w / 2 - gap / 2 - w;
  return [
    { name: 'eye_l', type, x: left, y, w, h, asPath },
    { name: 'eye_r', type, x: CANVAS.w / 2 + gap / 2, y, w, h, asPath },
  ];
}

/** pupils sized relative to the eyes, centred inside them */
export function pupils(size = 21, eyeW = 58, eyeH = 51, eyeY = 36): ObjSpec[] {
  const gap = 32;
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

/** default eye-pair geometry used by the cute/cartoon sets */
export const EYE_W = 62;
export const EYE_H = 55;
export const EYE_Y = 32;
export const EYE_GAP = 28;
export const EYE_LX = CANVAS.w / 2 - EYE_GAP / 2 - EYE_W;
export const EYE_RX = CANVAS.w / 2 + EYE_GAP / 2;

/**
 * Eye construction styles.
 *
 * The device is 1-bit, and the background is black, so hue is meaningless and a
 * "black eyeball" would simply be invisible. What actually differentiates eyes
 * is *structure*: how many stacked layers there are, their relative sizes, and
 * the pupil's silhouette. Everything below is expressed in those terms.
 */
export type EyeStyle =
  /** white eye + small black pupil + white glint — the default, most "alive" */
  | 'classic'
  /** oversized pupil leaves only a thin white rim; reads younger / dopier */
  | 'bigPupil'
  /** pupil almost fills the eye: a white ring. mechanical, robotic */
  | 'ring'
  /** four concentric layers (white/black/white/black) — bullseye */
  | 'target'
  /** classic plus a second smaller highlight; glossiest, most kawaii */
  | 'twinGlint'
  /** flat white, no pupil. use with happy/sparkle/heart eye shapes */
  | 'solid'
  /** tall narrow pupil — alert, feline */
  | 'catEye'
  /** cross-shaped pupil — dazed or mechanical */
  | 'crossPupil'
  /** rectangular eye and pupil — retro pixel robot */
  | 'pixel'
  /** mid-grey pupil: sits on the 128 threshold so dithered export gives a halftone */
  | 'dim';

export const EYE_STYLE_LABELS: Record<EyeStyle, string> = {
  classic: '经典（黑瞳+高光）',
  bigPupil: '大瞳（白细边）',
  ring: '环形（机械）',
  target: '靶心（四层）',
  twinGlint: '双高光（最润）',
  solid: '纯白（无瞳）',
  catEye: '猫眼（竖瞳）',
  crossPupil: '十字瞳',
  pixel: '像素方瞳',
  dim: '灰瞳（需开抖动）',
};

/** grey that lands exactly on the export threshold, so dithering yields halftone */
const HALFTONE = '#808080';

/**
 * Build the eye pair as a stack of layers. Later entries draw on top, so the
 * order here is eye → pupil → highlight.
 */
export function eyeStack(
  size = EYE_W,
  height = EYE_H,
  y = EYE_Y,
  pupil = 22,
  glint = 9,
  style: EyeStyle = 'classic',
  /** override the pair's x positions so callers with their own layout can reuse this */
  lx = EYE_LX,
  rx = EYE_RX,
): ObjSpec[] {
  const rect = style === 'pixel';
  const eyeType: ObjType = rect ? 'rect' : 'ellipse';
  const centred = (ex: number, w: number) => ex + size / 2 - w / 2;
  const rowY = (h: number) => y + height / 2 - h / 2;
  const EYE_LX = lx;
  const EYE_RX = rx;

  const out: ObjSpec[] = [
    { name: 'eye_l', type: eyeType, x: EYE_LX, y, w: size, h: height, asPath: true },
    { name: 'eye_r', type: eyeType, x: EYE_RX, y, w: size, h: height, asPath: true },
  ];

  const addPair = (
    base: string,
    type: ObjType,
    w: number,
    h: number,
    color: string,
    opts?: { dx?: number; dy?: number; asPath?: boolean },
  ) => {
    const dx = opts?.dx ?? 0;
    const dy = opts?.dy ?? 0;
    for (const [suffix, ex] of [
      ['l', EYE_LX],
      ['r', EYE_RX],
    ] as const) {
      out.push({
        name: `${base}_${suffix}`,
        type,
        x: Math.round(centred(ex, w) + dx),
        y: Math.round(rowY(h) + dy),
        w: Math.max(2, Math.round(w)),
        h: Math.max(2, Math.round(h)),
        props: { color },
        asPath: opts?.asPath,
      });
    }
  };

  const glintOffset = (p: number) => ({ dx: p * 0.26, dy: -p * 0.2 });

  switch (style) {
    case 'solid':
      break;

    case 'bigPupil': {
      const p = Math.round(size * 0.66);
      addPair('pupil', 'ellipse', p, p, '#000000');
      addPair('glint', 'ellipse', glint, glint, '#ffffff', glintOffset(p));
      break;
    }

    case 'ring': {
      const p = Math.round(Math.min(size, height) * 0.78);
      addPair('pupil', 'ellipse', p, p, '#000000');
      break;
    }

    case 'target': {
      const p1 = Math.round(Math.min(size, height) * 0.74);
      addPair('pupil', 'ellipse', p1, p1, '#000000');
      addPair('iris', 'ellipse', Math.round(p1 * 0.6), Math.round(p1 * 0.6), '#ffffff');
      addPair('core', 'ellipse', Math.round(p1 * 0.26), Math.round(p1 * 0.26), '#000000');
      break;
    }

    case 'twinGlint':
      addPair('pupil', 'ellipse', pupil, pupil, '#000000');
      addPair('glint', 'ellipse', glint, glint, '#ffffff', glintOffset(pupil));
      addPair('glint2', 'ellipse', Math.max(2, Math.round(glint * 0.5)), Math.max(2, Math.round(glint * 0.5)), '#ffffff', {
        dx: -pupil * 0.22,
        dy: pupil * 0.3,
      });
      break;

    case 'catEye': {
      const w = Math.max(3, Math.round(pupil * 0.45));
      const h = Math.round(height * 0.72);
      addPair('pupil', 'ellipse', w, h, '#000000');
      addPair('glint', 'ellipse', Math.max(2, Math.round(glint * 0.7)), Math.max(2, Math.round(glint * 0.7)), '#ffffff', {
        dx: w * 0.9,
        dy: -h * 0.22,
      });
      break;
    }

    case 'crossPupil': {
      const p = Math.round(Math.min(size, height) * 0.55);
      addPair('pupil', 'cross', p, p, '#000000', { asPath: true });
      break;
    }

    case 'pixel': {
      const p = Math.round(size * 0.4);
      addPair('pupil', 'rect', p, p, '#000000');
      addPair('glint', 'rect', Math.max(2, Math.round(p * 0.28)), Math.max(2, Math.round(p * 0.28)), '#ffffff', {
        dx: p * 0.28,
        dy: -p * 0.26,
      });
      break;
    }

    case 'dim': {
      const p = Math.round(size * 0.5);
      addPair('pupil', 'ellipse', p, p, HALFTONE);
      addPair('glint', 'ellipse', glint, glint, '#ffffff', glintOffset(p));
      break;
    }

    case 'classic':
    default:
      addPair('pupil', 'ellipse', pupil, pupil, '#000000');
      addPair('glint', 'ellipse', glint, glint, '#ffffff', glintOffset(pupil));
      break;
  }

  return out;
}
