import {
  EaseCurve,
  LarkObject,
  LarkState,
  ObjType,
  PathPoint,
  Track,
  defaultProps,
  formatBezier,
  uid,
} from './schema';
import { encodePath, shapeToPath } from '../runtime/pathMorph';
import { EYE_STYLE_LABELS, EyeStyle as EyeStyleName, eyeStack } from '../examples/builder';
import {
  eyeAngry,
  eyeClosed,
  eyeHappy,
  eyeHeart,
  eyeRound,
  eyeSad,
  eyeSparkle,
  eyeSquint,
  eyeUp,
  eyeWide,
} from '../examples/eyeShapes';

/* ============================================================
   Recipe — every field is a user-facing dropdown
   ============================================================ */

export type EyeKind = 'round' | 'wide' | 'happy' | 'squint' | 'closed' | 'sad' | 'angry' | 'sparkle' | 'heart' | 'up';
export type BrowKind = 'none' | 'flat' | 'raised' | 'lowered' | 'oneUp' | 'worried';
export type MouthKind = 'none' | 'smile' | 'frown' | 'open' | 'line' | 'wave' | 'small';
export type ExtraKind = 'none' | 'tear' | 'sweat' | 'stars' | 'bolt' | 'blush' | 'note';
export type MotionKind = 'none' | 'blink' | 'bob' | 'sway' | 'pulse' | 'shake' | 'breathe' | 'spin';
export type TempoKind = 'slow' | 'normal' | 'lively' | 'rapid';

export interface Recipe {
  eye: EyeKind;
  brow: BrowKind;
  mouth: MouthKind;
  extra: ExtraKind;
  motion: MotionKind;
  tempo: TempoKind;
  /** 1..5 — scales deformation amplitude and how much the easing overshoots */
  intensity: number;
  /** adds a pupil + glint stack; off for shapes that read better solid */
  pupils: boolean;
  /** how the eye is layered (classic / ring / target / cat / pixel / ...) */
  eyeStyle: EyeStyleName;
}

export const DEFAULT_RECIPE: Recipe = {
  eye: 'round',
  brow: 'none',
  mouth: 'none',
  extra: 'none',
  motion: 'blink',
  tempo: 'normal',
  intensity: 3,
  pupils: true,
  eyeStyle: 'classic',
};

export const EYE_LABELS: Record<EyeKind, string> = {
  round: '圆眼',
  wide: '大眼',
  happy: '笑眼 ^^',
  squint: '眯眼',
  closed: '闭眼',
  sad: '垂眼',
  angry: '怒眼',
  sparkle: '星星眼',
  heart: '爱心眼',
  up: '上翻眼',
};

export const BROW_LABELS: Record<BrowKind, string> = {
  none: '无',
  flat: '平眉',
  raised: '上扬',
  lowered: '下压',
  oneUp: '单边挑',
  worried: '担忧',
};

export const MOUTH_LABELS: Record<MouthKind, string> = {
  none: '无',
  smile: '微笑',
  frown: '下撇',
  open: '张嘴',
  line: '一条线',
  wave: '波浪',
  small: '小圆嘴',
};

export const EXTRA_LABELS: Record<ExtraKind, string> = {
  none: '无',
  tear: '泪滴',
  sweat: '汗珠',
  stars: '星星',
  bolt: '闪电',
  blush: '腮红',
  note: '音符',
};

export const MOTION_LABELS: Record<MotionKind, string> = {
  none: '静止',
  blink: '眨眼',
  bob: '上下浮动',
  sway: '左右摆',
  pulse: '脉动',
  shake: '颤抖',
  breathe: '呼吸',
  spin: '旋转',
};

export { EYE_STYLE_LABELS };
export type { EyeStyleName };

export const TEMPO_LABELS: Record<TempoKind, string> = {
  slow: '缓慢',
  normal: '平稳',
  lively: '活泼',
  rapid: '急促',
};

/* ============================================================
   Tuning tables
   ============================================================ */

const EYE_SHAPES: Record<EyeKind, () => PathPoint[]> = {
  round: eyeRound,
  wide: eyeWide,
  happy: eyeHappy,
  squint: eyeSquint,
  closed: eyeClosed,
  sad: eyeSad,
  angry: eyeAngry,
  sparkle: eyeSparkle,
  heart: eyeHeart,
  up: eyeUp,
};

const TEMPO_DURATION: Record<TempoKind, number> = {
  slow: 3.2,
  normal: 2.0,
  lively: 1.3,
  rapid: 0.8,
};

/** how many motion cycles fit in one loop */
const TEMPO_CYCLES: Record<TempoKind, number> = {
  slow: 1,
  normal: 2,
  lively: 3,
  rapid: 5,
};

const BOUNCE = formatBezier(0.34, 1.56, 0.64, 1);
const SNAP = formatBezier(0.22, 1, 0.36, 1);

/** amplitude multiplier: intensity 1 is subtle, 5 is cartoon-loud */
function amp(intensity: number): number {
  return 0.08 + (Math.max(1, Math.min(5, intensity)) - 1) * 0.105; // 0.08 .. 0.5
}

/** high intensity gets overshoot; low intensity stays smooth */
function punch(intensity: number): EaseCurve {
  if (intensity >= 5) return SNAP;
  if (intensity >= 4) return BOUNCE;
  return 'easeInOut';
}

/* ============================================================
   Layout — everything is proportional so it fits any canvas size
   ============================================================ */

interface Layout {
  eyeW: number;
  eyeH: number;
  eyeY: number;
  leftX: number;
  rightX: number;
  cx: number;
}

function layoutFor(canvas: { w: number; h: number }): Layout {
  const eyeW = Math.round(canvas.w * 0.23);
  const eyeH = Math.round(canvas.h * 0.4);
  const gap = Math.round(canvas.w * 0.11);
  return {
    eyeW,
    eyeH,
    eyeY: Math.round(canvas.h * 0.25),
    leftX: Math.round(canvas.w / 2 - gap / 2 - eyeW),
    rightX: Math.round(canvas.w / 2 + gap / 2),
    cx: canvas.w / 2,
  };
}

function obj(
  name: string,
  type: ObjType,
  x: number,
  y: number,
  w: number,
  h: number,
  extra?: { color?: string; opacity?: number; flipV?: boolean; asPath?: boolean; angle?: number },
): LarkObject {
  const o: LarkObject = {
    id: uid('obj'),
    name,
    type,
    props: defaultProps({
      frame: { x, y, w, h },
      color: extra?.color ?? '#ffffff',
      opacity: extra?.opacity ?? 1,
      flipV: extra?.flipV ?? false,
      lookWeight: name.startsWith('eye_') || name.startsWith('pupil_') || name.startsWith('glint_') ? 1 : 0,
      ...(extra?.angle ? { rotation: { anchorX: 0.5, anchorY: 0.5, angle: extra.angle } } : {}),
    }),
  };
  if (extra?.asPath) {
    o.type = 'path';
    o.path = shapeToPath(type);
  }
  return o;
}

function kf(t: number, value: number | string, curve: EaseCurve = 'easeInOut') {
  return { t, value, curve };
}

/** two-value oscillation across `cycles` periods */
function osc(objectId: string, prop: Track['prop'], dur: number, cycles: number, lo: number, hi: number, curve: EaseCurve = 'easeInOut'): Track {
  const keyframes = [];
  const step = dur / (cycles * 2);
  for (let i = 0; i <= cycles * 2; i++) {
    keyframes.push(kf(Number((i * step).toFixed(3)), i % 2 === 0 ? lo : hi, curve));
  }
  return { objectId, prop, keyframes };
}

/* ============================================================
   Compose
   ============================================================ */

export interface Composed {
  objects: LarkObject[];
  tracks: Track[];
  duration: number;
  /** human-readable summary for the status bar */
  summary: string;
}

export function composeExpression(recipe: Recipe, canvas: { w: number; h: number }): Composed {
  const L = layoutFor(canvas);
  const dur = TEMPO_DURATION[recipe.tempo];
  const cycles = TEMPO_CYCLES[recipe.tempo];
  const a = amp(recipe.intensity);
  const curve = punch(recipe.intensity);

  const objects: LarkObject[] = [];
  const tracks: Track[] = [];

  // ---- eyes ----
  // Some eye shapes read better with no pupil at all; and some styles (solid,
  // ring) deliberately emit no pupil/glint layers, so downstream tracks must be
  // guarded rather than assuming those objects exist.
  const eyeShape = EYE_SHAPES[recipe.eye]();
  const solidEye = recipe.eye === 'sparkle' || recipe.eye === 'heart' || recipe.eye === 'closed';
  const style: EyeStyleName = !recipe.pupils || solidEye ? 'solid' : recipe.eyeStyle;
  const pupilSize = Math.round(L.eyeW * 0.38);
  const glintSize = Math.max(3, Math.round(pupilSize * 0.4));

  for (const spec of eyeStack(L.eyeW, L.eyeH, L.eyeY, pupilSize, glintSize, style, L.leftX, L.rightX)) {
    const o = obj(spec.name, spec.type, spec.x, spec.y, spec.w, spec.h, {
      color: (spec.props?.color as string) ?? '#ffffff',
      asPath: spec.asPath,
    });
    objects.push(o);
  }
  const byName = (n: string) => objects.find((o) => o.name === n) ?? null;
  const eyeL = byName('eye_l')!;
  const eyeR = byName('eye_r')!;
  // the chosen eye silhouette replaces the default ellipse path
  for (const e of [eyeL, eyeR]) {
    e.type = 'path';
    e.path = eyeShape.map((p) => ({ ...p }));
  }

  // ---- brows ----
  const browW = Math.round(L.eyeW * 0.95);
  const browH = Math.max(4, Math.round(canvas.h * 0.09));
  const browY = Math.max(2, L.eyeY - browH - Math.round(canvas.h * 0.06));
  if (recipe.brow !== 'none') {
    const tilt = { flat: 0, raised: -10, lowered: 20, oneUp: 0, worried: -16 }[recipe.brow] ?? 0;
    const shape: ObjType = recipe.brow === 'flat' ? 'trapezoid' : 'arc';
    const bl = obj('brow_l', shape, L.leftX, browY, browW, browH, { asPath: true, angle: tilt });
    const br = obj('brow_r', shape, L.rightX, browY, browW, browH, {
      asPath: true,
      angle: recipe.brow === 'oneUp' ? -18 : -tilt,
    });
    if (recipe.brow === 'oneUp') bl.props.rotation.angle = 4;
    objects.push(bl, br);
    // brows react to the emotion with a small settle
    tracks.push({
      objectId: bl.id,
      prop: 'translation.y',
      keyframes: [kf(0, 0), kf(dur * 0.25, -a * canvas.h * 0.12, curve), kf(dur * 0.75, -a * canvas.h * 0.12), kf(dur, 0)],
    });
    tracks.push({
      objectId: br.id,
      prop: 'translation.y',
      keyframes: [kf(0, 0), kf(dur * 0.25, -a * canvas.h * 0.12, curve), kf(dur * 0.75, -a * canvas.h * 0.12), kf(dur, 0)],
    });
  }

  // ---- mouth ----
  if (recipe.mouth !== 'none') {
    const mw = Math.round(canvas.w * (recipe.mouth === 'small' ? 0.09 : 0.18));
    const mh = Math.round(canvas.h * (recipe.mouth === 'line' ? 0.05 : recipe.mouth === 'open' ? 0.2 : 0.13));
    const my = Math.round(canvas.h * 0.72);
    const mx = Math.round(L.cx - mw / 2);
    const spec: Record<MouthKind, { type: ObjType; flipV?: boolean; asPath?: boolean }> = {
      none: { type: 'rect' },
      smile: { type: 'arc', flipV: true, asPath: true },
      frown: { type: 'arc', asPath: true },
      open: { type: 'ellipse' },
      line: { type: 'rect' },
      wave: { type: 'wave', asPath: true },
      small: { type: 'ellipse' },
    };
    const s = spec[recipe.mouth];
    const mouth = obj('mouth', s.type, mx, my, mw, mh, { flipV: s.flipV, asPath: s.asPath });
    objects.push(mouth);
    if (recipe.mouth === 'open' || recipe.mouth === 'wave' || recipe.mouth === 'small') {
      // talking-ish motion for shapes that can open
      tracks.push(osc(mouth.id, 'scale.y', dur, cycles, 1 - a * 0.6, 1 + a * 1.4, curve));
    } else {
      tracks.push(osc(mouth.id, 'scale.x', dur, Math.max(1, cycles - 1), 1 - a * 0.3, 1 + a * 0.4));
    }
  }

  // ---- extras ----
  if (recipe.extra !== 'none') {
    const add = (name: string, type: ObjType, x: number, y: number, w: number, h: number, opacity = 0) =>
      obj(name, type, x, y, w, h, { asPath: type !== 'ellipse', opacity });

    if (recipe.extra === 'blush') {
      const bw = Math.round(canvas.w * 0.13);
      const bh = Math.round(canvas.h * 0.1);
      const by = Math.round(canvas.h * 0.66);
      const l = obj('blush_l', 'ellipse', Math.round(canvas.w * 0.07), by, bw, bh, { opacity: 0.85 });
      const r = obj('blush_r', 'ellipse', Math.round(canvas.w * 0.8), by, bw, bh, { opacity: 0.85 });
      objects.push(l, r);
      tracks.push(osc(l.id, 'scale.x', dur, cycles, 0.9, 1 + a * 0.5));
      tracks.push(osc(r.id, 'scale.x', dur, cycles, 0.9, 1 + a * 0.5));
    } else if (recipe.extra === 'stars') {
      const ss = Math.round(canvas.w * 0.09);
      const l = add('star_l', 'star', Math.round(canvas.w * 0.05), Math.round(canvas.h * 0.12), ss, ss, 1);
      const r = add('star_r', 'star', Math.round(canvas.w * 0.86), Math.round(canvas.h * 0.12), ss, ss, 1);
      objects.push(l, r);
      tracks.push({ objectId: l.id, prop: 'rotation.angle', keyframes: [kf(0, 0, 'linear'), kf(dur, 180, 'linear')] });
      tracks.push({ objectId: r.id, prop: 'rotation.angle', keyframes: [kf(0, 0, 'linear'), kf(dur, -180, 'linear')] });
      tracks.push(osc(l.id, 'scale.x', dur, cycles, 0.7, 1.15));
      tracks.push(osc(r.id, 'scale.x', dur, cycles, 1.15, 0.7));
    } else if (recipe.extra === 'bolt') {
      const bw = Math.round(canvas.w * 0.1);
      const bh = Math.round(canvas.h * 0.26);
      const l = add('bolt_l', 'bolt', Math.round(canvas.w * 0.06), Math.round(canvas.h * 0.06), bw, bh);
      const r = add('bolt_r', 'bolt', Math.round(canvas.w * 0.84), Math.round(canvas.h * 0.06), bw, bh);
      objects.push(l, r);
      // hard on/off: fades get eaten by the 1-bit threshold
      for (const [i, b] of [l, r].entries()) {
        const o = i * 0.08;
        tracks.push({
          objectId: b.id,
          prop: 'opacity',
          keyframes: [
            kf(0 + o, 0, 'linear'),
            kf(dur * 0.15 + o, 1, 'linear'),
            kf(dur * 0.3 + o, 0, 'linear'),
            kf(dur * 0.55 + o, 1, 'linear'),
            kf(dur * 0.7 + o, 0, 'linear'),
            kf(dur, 0, 'linear'),
          ],
        });
      }
    } else {
      // tear / sweat / note all travel and fade
      const dw = Math.round(canvas.w * 0.06);
      const dh = Math.round(canvas.h * 0.15);
      const type: ObjType = recipe.extra === 'note' ? 'diamond' : 'teardrop';
      const startY = recipe.extra === 'sweat' ? Math.round(canvas.h * 0.14) : Math.round(canvas.h * 0.6);
      const x = recipe.extra === 'sweat' ? Math.round(canvas.w * 0.78) : Math.round(canvas.w * 0.24);
      const d = add(recipe.extra, type, x, startY, dw, dh);
      objects.push(d);
      const travel = recipe.extra === 'note' ? -canvas.h * 0.22 : canvas.h * 0.26;
      tracks.push({
        objectId: d.id,
        prop: 'opacity',
        keyframes: [kf(0, 0), kf(dur * 0.25, 1), kf(dur * 0.8, 1), kf(dur * 0.95, 0)],
      });
      tracks.push({
        objectId: d.id,
        prop: 'translation.y',
        keyframes: [kf(dur * 0.25, 0), kf(dur * 0.95, travel)],
      });
      if (recipe.extra === 'note') {
        tracks.push({
          objectId: d.id,
          prop: 'rotation.angle',
          keyframes: [kf(dur * 0.25, -14), kf(dur * 0.95, 14)],
        });
      }
    }
  }

  // ---- looping motion applied to the eye group ----
  const eyeIds = [eyeL.id, eyeR.id];
  // every non-eye layer the style happened to emit (pupil/glint/iris/core/glint2)
  const followIds = objects
    .filter((o) => /^(pupil|glint|glint2|iris|core)_/.test(o.name))
    .map((o) => o.id);

  switch (recipe.motion) {
    case 'blink': {
      // a blink is a shape change, not a squash — morph to closed and back
      const closed = encodePath(eyeClosed());
      const open = encodePath(eyeShape);
      const at = dur * 0.62;
      for (const [i, id] of eyeIds.entries()) {
        const o = i * 0.02;
        tracks.push({
          objectId: id,
          prop: 'path',
          keyframes: [kf(0, open), kf(at + o, open), kf(at + 0.09 + o, closed), kf(at + 0.19 + o, open), kf(dur, open)],
        });
      }
      for (const id of followIds) {
        tracks.push({
          objectId: id,
          prop: 'scale.y',
          keyframes: [kf(at, 1), kf(at + 0.09, 0.1), kf(at + 0.19, 1, curve), kf(dur, 1)],
        });
      }
      break;
    }
    case 'bob':
      for (const id of [...eyeIds, ...followIds]) {
        tracks.push(osc(id, 'translation.y', dur, cycles, -a * canvas.h * 0.1, a * canvas.h * 0.1, curve));
      }
      for (const id of eyeIds) tracks.push(osc(id, 'scale.y', dur, cycles, 1 + a * 0.15, 1 - a * 0.15));
      break;
    case 'sway':
      for (const id of eyeIds) tracks.push(osc(id, 'translation.x', dur, cycles, -a * canvas.w * 0.06, a * canvas.w * 0.06, curve));
      // pupils lag slightly, which reads as weight
      for (const id of followIds) tracks.push(osc(id, 'translation.x', dur, cycles, -a * canvas.w * 0.085, a * canvas.w * 0.085, curve));
      break;
    case 'pulse':
      for (const id of eyeIds) {
        tracks.push(osc(id, 'scale.x', dur, cycles, 1, 1 + a, curve));
        tracks.push(osc(id, 'scale.y', dur, cycles, 1, 1 + a, curve));
      }
      break;
    case 'shake':
      for (const id of eyeIds) tracks.push(osc(id, 'translation.x', dur, cycles * 4, -a * canvas.w * 0.03, a * canvas.w * 0.03, 'linear'));
      for (const id of followIds) tracks.push(osc(id, 'translation.x', dur, cycles * 4, a * canvas.w * 0.04, -a * canvas.w * 0.04, 'linear'));
      break;
    case 'breathe':
      for (const id of eyeIds) {
        tracks.push({ objectId: id, prop: 'scale.y', keyframes: [kf(0, 1), kf(dur / 2, 1 - a * 0.35), kf(dur, 1)] });
        tracks.push({ objectId: id, prop: 'opacity', keyframes: [kf(0, 1), kf(dur / 2, 1 - a * 0.3), kf(dur, 1)] });
      }
      break;
    case 'spin':
      for (const [i, id] of eyeIds.entries()) {
        const dir = i === 0 ? 1 : -1;
        tracks.push({
          objectId: id,
          prop: 'rotation.angle',
          keyframes: [kf(0, 0, 'linear'), kf(dur / 2, 180 * dir, 'linear'), kf(dur, 360 * dir, 'linear')],
        });
      }
      break;
    case 'none':
    default:
      // even "static" needs two keyframes or nothing animates at all
      for (const id of eyeIds) {
        tracks.push({ objectId: id, prop: 'scale.x', keyframes: [kf(0, 1), kf(dur / 2, 1 + a * 0.06), kf(dur, 1)] });
      }
      break;
  }

  const parts = [
    EYE_LABELS[recipe.eye],
    recipe.brow !== 'none' ? BROW_LABELS[recipe.brow] + '眉' : null,
    recipe.mouth !== 'none' ? MOUTH_LABELS[recipe.mouth] : null,
    recipe.extra !== 'none' ? EXTRA_LABELS[recipe.extra] : null,
    MOTION_LABELS[recipe.motion],
    TEMPO_LABELS[recipe.tempo],
    `强度${recipe.intensity}`,
  ].filter(Boolean);

  return { objects, tracks, duration: dur, summary: parts.join(' · ') };
}

/** Build a whole state from a recipe, ready to drop into a scene. */
export function composeState(recipe: Recipe, canvas: { w: number; h: number }, name?: string): LarkState {
  const { objects, tracks, duration, summary } = composeExpression(recipe, canvas);
  return {
    id: uid('state'),
    name: name ?? summary.split(' · ').slice(0, 2).join(' '),
    duration,
    transition: { duration: 0.35, curve: 'easeInOut' },
    objects,
    tracks,
  };
}
