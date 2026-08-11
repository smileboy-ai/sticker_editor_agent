import { Scene } from '../model/schema';
import { ANTICIPATE, BOUNCE, CANVAS, SNAP, buildScene, morph, oscillate, track } from './builder';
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
  eyeWobble,
} from './eyeShapes';

/**
 * Cute + cartoon scenes. Two things separate these from the earlier batch:
 * the eyes are real morphing paths (not scaled ellipses), and the squash /
 * stretch is pushed far past "tasteful" — 0.3x to 2.2x rather than 0.9x to 1.1x.
 */

const EYE_W = 58;
const EYE_H = 58;
const EYE_Y = 34;
const GAP = 26;
const LX = CANVAS.w / 2 - GAP / 2 - EYE_W;
const RX = CANVAS.w / 2 + GAP / 2;

/** white eye + black pupil + white glint — the glint is what makes it read as alive */
function eyeStack(size = EYE_W, height = EYE_H, y = EYE_Y, pupil = 22, glint = 9) {
  const px = (ex: number) => ex + size / 2 - pupil / 2;
  const py = y + height / 2 - pupil / 2;
  return [
    { name: 'eye_l', type: 'ellipse' as const, x: LX, y, w: size, h: height, asPath: true },
    { name: 'eye_r', type: 'ellipse' as const, x: RX, y, w: size, h: height, asPath: true },
    { name: 'pupil_l', type: 'ellipse' as const, x: px(LX), y: py, w: pupil, h: pupil, props: { color: '#000000' } },
    { name: 'pupil_r', type: 'ellipse' as const, x: px(RX), y: py, w: pupil, h: pupil, props: { color: '#000000' } },
    {
      name: 'glint_l',
      type: 'ellipse' as const,
      x: px(LX) + pupil * 0.52,
      y: py + pupil * 0.12,
      w: glint,
      h: glint,
    },
    {
      name: 'glint_r',
      type: 'ellipse' as const,
      x: px(RX) + pupil * 0.52,
      y: py + pupil * 0.12,
      w: glint,
      h: glint,
    },
  ];
}

/* ============================================================
   可爱风
   ============================================================ */

/** 可爱眨眼：圆眼 → 闭眼 → 睁开时轻微过冲 */
export function createCuteBlinkScene(): Scene {
  return buildScene({
    name: '可爱眨眼',
    stateName: '眨眼',
    duration: 2.8,
    objects: eyeStack(),
    tracks: (o) => [
      // the shape itself changes — not a vertical squash
      morph(o.eye_l.id, [[0, eyeRound()], [1.0, eyeRound()], [1.14, eyeClosed()], [1.3, eyeRound()], [2.8, eyeRound()]]),
      morph(o.eye_r.id, [[0, eyeRound()], [1.02, eyeRound()], [1.16, eyeClosed()], [1.32, eyeRound()], [2.8, eyeRound()]]),
      // pupils hide during the blink and pop back with overshoot
      track(o.pupil_l.id, 'scale.y', [[1.0, 1], [1.14, 0.1], [1.3, 1.15, BOUNCE], [1.42, 1], [2.8, 1]]),
      track(o.pupil_r.id, 'scale.y', [[1.02, 1], [1.16, 0.1], [1.32, 1.15, BOUNCE], [1.44, 1], [2.8, 1]]),
      track(o.glint_l.id, 'opacity', [[1.0, 1], [1.1, 0], [1.34, 1], [2.8, 1]], 'linear'),
      track(o.glint_r.id, 'opacity', [[1.02, 1], [1.12, 0], [1.36, 1], [2.8, 1]], 'linear'),
      // slow idle breathing keeps it from looking frozen between blinks
      track(o.eye_l.id, 'scale.x', [[0, 1], [1.4, 1.03], [2.8, 1]]),
      track(o.eye_r.id, 'scale.x', [[0, 1], [1.4, 1.03], [2.8, 1]]),
    ],
  });
}

/** 甜笑：眼睛弯成 ^^ + 腮红浮现 */
export function createCuteSmileScene(): Scene {
  return buildScene({
    name: '甜笑',
    stateName: '甜笑',
    duration: 2.4,
    objects: [
      ...eyeStack(),
      { name: 'blush_l', type: 'ellipse', x: 20, y: 92, w: 34, h: 15, props: { opacity: 0 } },
      { name: 'blush_r', type: 'ellipse', x: 186, y: 92, w: 34, h: 15, props: { opacity: 0 } },
      { name: 'mouth', type: 'arc', x: 100, y: 100, w: 40, h: 18, asPath: true, props: { flipV: true } },
    ],
    tracks: (o) => [
      morph(o.eye_l.id, [[0, eyeRound()], [0.5, eyeHappy(), BOUNCE], [1.8, eyeHappy()], [2.4, eyeRound()]]),
      morph(o.eye_r.id, [[0, eyeRound()], [0.5, eyeHappy(), BOUNCE], [1.8, eyeHappy()], [2.4, eyeRound()]]),
      // pupils shrink away as the eyes squeeze into smiles
      track(o.pupil_l.id, 'scale.y', [[0, 1], [0.5, 0.3], [1.8, 0.3], [2.4, 1]]),
      track(o.pupil_r.id, 'scale.y', [[0, 1], [0.5, 0.3], [1.8, 0.3], [2.4, 1]]),
      track(o.glint_l.id, 'opacity', [[0, 1], [0.4, 0], [2.0, 0], [2.4, 1]], 'linear'),
      track(o.glint_r.id, 'opacity', [[0, 1], [0.4, 0], [2.0, 0], [2.4, 1]], 'linear'),
      track(o.blush_l.id, 'opacity', [[0.2, 0], [0.7, 0.9], [1.8, 0.9], [2.3, 0]]),
      track(o.blush_r.id, 'opacity', [[0.2, 0], [0.7, 0.9], [1.8, 0.9], [2.3, 0]]),
      track(o.blush_l.id, 'scale.x', [[0.7, 0.85], [1.25, 1.1], [1.8, 0.85]]),
      track(o.blush_r.id, 'scale.x', [[0.7, 0.85], [1.25, 1.1], [1.8, 0.85]]),
      track(o.mouth.id, 'scale.x', [[0, 0.7], [0.5, 1.15, BOUNCE], [1.8, 1.15], [2.4, 0.7]]),
    ],
  });
}

/** 星星眼：圆眼炸成星星 + 闪烁旋转 */
export function createCuteStarEyesScene(): Scene {
  return buildScene({
    name: '星星眼',
    stateName: '星星眼',
    duration: 2.0,
    objects: eyeStack(60, 60, 32, 20, 8),
    tracks: (o) => [
      // anticipate (shrink) then burst into a star — the dip is what sells the pop
      morph(o.eye_l.id, [[0, eyeRound()], [0.28, eyeSparkle(), SNAP], [1.5, eyeSparkle()], [2.0, eyeRound()]]),
      morph(o.eye_r.id, [[0, eyeRound()], [0.32, eyeSparkle(), SNAP], [1.5, eyeSparkle()], [2.0, eyeRound()]]),
      track(o.eye_l.id, 'scale.x', [[0, 1], [0.16, 0.72, ANTICIPATE], [0.34, 1.28, BOUNCE], [0.5, 1.1], [2.0, 1]]),
      track(o.eye_l.id, 'scale.y', [[0, 1], [0.16, 0.72, ANTICIPATE], [0.34, 1.28, BOUNCE], [0.5, 1.1], [2.0, 1]]),
      track(o.eye_r.id, 'scale.x', [[0, 1], [0.2, 0.72, ANTICIPATE], [0.38, 1.28, BOUNCE], [0.54, 1.1], [2.0, 1]]),
      track(o.eye_r.id, 'scale.y', [[0, 1], [0.2, 0.72, ANTICIPATE], [0.38, 1.28, BOUNCE], [0.54, 1.1], [2.0, 1]]),
      track(o.eye_l.id, 'rotation.angle', [[0.34, -12], [1.5, 12], [2.0, 0]]),
      track(o.eye_r.id, 'rotation.angle', [[0.38, 12], [1.5, -12], [2.0, 0]]),
      // pupils vanish inside the star
      track(o.pupil_l.id, 'opacity', [[0, 1], [0.3, 0], [1.6, 0], [2.0, 1]], 'linear'),
      track(o.pupil_r.id, 'opacity', [[0, 1], [0.34, 0], [1.6, 0], [2.0, 1]], 'linear'),
      track(o.glint_l.id, 'opacity', [[0, 1], [0.3, 0], [1.6, 0], [2.0, 1]], 'linear'),
      track(o.glint_r.id, 'opacity', [[0, 1], [0.34, 0], [1.6, 0], [2.0, 1]], 'linear'),
    ],
  });
}

/** 心动：眼睛变爱心 + 双拍心跳 */
export function createCuteLoveScene(): Scene {
  return buildScene({
    name: '心动',
    stateName: '心动',
    duration: 1.6,
    objects: [
      ...eyeStack(58, 54, 36, 18, 7),
      { name: 'blush_l', type: 'ellipse', x: 22, y: 94, w: 30, h: 13, props: { opacity: 0.8 } },
      { name: 'blush_r', type: 'ellipse', x: 188, y: 94, w: 30, h: 13, props: { opacity: 0.8 } },
    ],
    tracks: (o) => [
      morph(o.eye_l.id, [[0, eyeRound()], [0.24, eyeHeart(), BOUNCE], [1.6, eyeHeart()]]),
      morph(o.eye_r.id, [[0, eyeRound()], [0.24, eyeHeart(), BOUNCE], [1.6, eyeHeart()]]),
      // lub-dub: strong beat, weak beat, rest
      track(o.eye_l.id, 'scale.x', [[0.24, 1], [0.4, 1.34, SNAP], [0.6, 1], [0.76, 1.16], [0.94, 1], [1.6, 1]]),
      track(o.eye_l.id, 'scale.y', [[0.24, 1], [0.4, 1.34, SNAP], [0.6, 1], [0.76, 1.16], [0.94, 1], [1.6, 1]]),
      track(o.eye_r.id, 'scale.x', [[0.24, 1], [0.4, 1.34, SNAP], [0.6, 1], [0.76, 1.16], [0.94, 1], [1.6, 1]]),
      track(o.eye_r.id, 'scale.y', [[0.24, 1], [0.4, 1.34, SNAP], [0.6, 1], [0.76, 1.16], [0.94, 1], [1.6, 1]]),
      track(o.pupil_l.id, 'opacity', [[0, 1], [0.22, 0], [1.6, 0]], 'linear'),
      track(o.pupil_r.id, 'opacity', [[0, 1], [0.22, 0], [1.6, 0]], 'linear'),
      track(o.glint_l.id, 'opacity', [[0, 1], [0.22, 0], [1.6, 0]], 'linear'),
      track(o.glint_r.id, 'opacity', [[0, 1], [0.22, 0], [1.6, 0]], 'linear'),
      track(o.blush_l.id, 'scale.x', oscillate(1.6, 2, 0.9, 1.14)),
      track(o.blush_r.id, 'scale.x', oscillate(1.6, 2, 0.9, 1.14)),
    ],
  });
}

/** 好奇歪头：左右眼形状不同 + 整体倾斜 */
export function createCuteCuriousScene(): Scene {
  return buildScene({
    name: '好奇',
    stateName: '好奇',
    duration: 2.6,
    objects: eyeStack(56, 56, 34, 22, 9),
    tracks: (o) => [
      // deliberately asymmetric — identical eyes are what read as mechanical
      morph(o.eye_l.id, [[0, eyeRound()], [0.6, eyeWide(), BOUNCE], [2.0, eyeWide()], [2.6, eyeRound()]]),
      morph(o.eye_r.id, [[0, eyeRound()], [0.6, eyeSquint()], [2.0, eyeSquint()], [2.6, eyeRound()]]),
      // head tilt: the two eyes rotate and shift as one unit
      track(o.eye_l.id, 'rotation.angle', [[0, 0], [0.6, -9, BOUNCE], [2.0, -9], [2.6, 0]]),
      track(o.eye_r.id, 'rotation.angle', [[0, 0], [0.6, -9, BOUNCE], [2.0, -9], [2.6, 0]]),
      track(o.eye_l.id, 'translation.y', [[0, 0], [0.6, 5], [2.0, 5], [2.6, 0]]),
      track(o.eye_r.id, 'translation.y', [[0, 0], [0.6, -5], [2.0, -5], [2.6, 0]]),
      track(o.pupil_l.id, 'translation.y', [[0, 0], [0.6, 5], [2.0, 5], [2.6, 0]]),
      track(o.pupil_r.id, 'translation.y', [[0, 0], [0.6, -5], [2.0, -5], [2.6, 0]]),
      track(o.glint_l.id, 'translation.y', [[0, 0], [0.6, 5], [2.0, 5], [2.6, 0]]),
      track(o.glint_r.id, 'translation.y', [[0, 0], [0.6, -5], [2.0, -5], [2.6, 0]]),
      // pupils drift toward whatever caught its attention
      track(o.pupil_l.id, 'translation.x', [[0, 0], [0.9, 6], [2.0, 6], [2.6, 0]]),
      track(o.pupil_r.id, 'translation.x', [[0, 0], [0.9, 6], [2.0, 6], [2.6, 0]]),
    ],
  });
}

/** 撒娇：大眼 + 瞳孔放大 + 水汪汪轻颤 */
export function createCuteBegScene(): Scene {
  return buildScene({
    name: '撒娇',
    stateName: '撒娇',
    duration: 2.8,
    objects: [
      ...eyeStack(62, 62, 30, 28, 11),
      { name: 'blush_l', type: 'ellipse', x: 18, y: 98, w: 32, h: 14, props: { opacity: 0 } },
      { name: 'blush_r', type: 'ellipse', x: 190, y: 98, w: 32, h: 14, props: { opacity: 0 } },
      { name: 'mouth', type: 'arc', x: 106, y: 106, w: 28, h: 14, asPath: true },
    ],
    tracks: (o) => [
      morph(o.eye_l.id, [[0, eyeRound()], [0.5, eyeWide(), BOUNCE], [2.2, eyeWide()], [2.8, eyeRound()]]),
      morph(o.eye_r.id, [[0, eyeRound()], [0.5, eyeWide(), BOUNCE], [2.2, eyeWide()], [2.8, eyeRound()]]),
      // dilated pupils are the core "please" signal
      track(o.pupil_l.id, 'scale.x', [[0, 1], [0.5, 1.3, BOUNCE], [2.2, 1.3], [2.8, 1]]),
      track(o.pupil_l.id, 'scale.y', [[0, 1], [0.5, 1.3, BOUNCE], [2.2, 1.3], [2.8, 1]]),
      track(o.pupil_r.id, 'scale.x', [[0, 1], [0.5, 1.3, BOUNCE], [2.2, 1.3], [2.8, 1]]),
      track(o.pupil_r.id, 'scale.y', [[0, 1], [0.5, 1.3, BOUNCE], [2.2, 1.3], [2.8, 1]]),
      // tiny tremble = welling up
      track(o.pupil_l.id, 'translation.x', oscillate(2.8, 9, -1.4, 1.4), 'linear'),
      track(o.pupil_r.id, 'translation.x', oscillate(2.8, 9, 1.4, -1.4), 'linear'),
      track(o.glint_l.id, 'scale.x', [[0, 1], [0.5, 1.35], [2.2, 1.35], [2.8, 1]]),
      track(o.glint_r.id, 'scale.x', [[0, 1], [0.5, 1.35], [2.2, 1.35], [2.8, 1]]),
      track(o.blush_l.id, 'opacity', [[0.3, 0], [0.9, 0.85], [2.2, 0.85], [2.7, 0]]),
      track(o.blush_r.id, 'opacity', [[0.3, 0], [0.9, 0.85], [2.2, 0.85], [2.7, 0]]),
      track(o.mouth.id, 'scale.x', [[0, 1], [0.5, 0.75], [2.2, 0.75], [2.8, 1]]),
    ],
  });
}

/** 傻笑：眯眼 + 嘴角上扬 + 轻轻晃 */
export function createCuteGrinScene(): Scene {
  return buildScene({
    name: '傻笑',
    stateName: '傻笑',
    duration: 2.0,
    objects: [
      ...eyeStack(56, 52, 36, 20, 8),
      { name: 'mouth', type: 'arc', x: 96, y: 98, w: 48, h: 22, asPath: true, props: { flipV: true } },
    ],
    tracks: (o) => [
      morph(o.eye_l.id, [[0, eyeRound()], [0.4, eyeSquint()], [1.6, eyeSquint()], [2.0, eyeRound()]]),
      morph(o.eye_r.id, [[0, eyeRound()], [0.44, eyeSquint()], [1.6, eyeSquint()], [2.0, eyeRound()]]),
      track(o.pupil_l.id, 'opacity', [[0, 1], [0.38, 0], [1.7, 0], [2.0, 1]], 'linear'),
      track(o.pupil_r.id, 'opacity', [[0, 1], [0.42, 0], [1.7, 0], [2.0, 1]], 'linear'),
      track(o.glint_l.id, 'opacity', [[0, 1], [0.34, 0], [1.7, 0], [2.0, 1]], 'linear'),
      track(o.glint_r.id, 'opacity', [[0, 1], [0.38, 0], [1.7, 0], [2.0, 1]], 'linear'),
      // gentle sway sells the goofiness
      track(o.eye_l.id, 'rotation.angle', oscillate(2.0, 2, -5, 5)),
      track(o.eye_r.id, 'rotation.angle', oscillate(2.0, 2, 5, -5)),
      track(o.mouth.id, 'scale.x', [[0, 0.8], [0.4, 1.2, BOUNCE], [1.6, 1.2], [2.0, 0.8]]),
      track(o.mouth.id, 'rotation.angle', oscillate(2.0, 2, -4, 4)),
    ],
  });
}

/** 犯困：圆 → 眯 → 闭，一路往下沉 */
export function createCuteDrowsyScene(): Scene {
  return buildScene({
    name: '犯困',
    stateName: '犯困',
    duration: 3.6,
    objects: eyeStack(56, 56, 34, 22, 9),
    tracks: (o) => [
      // three-stage droop, then a snap back awake
      morph(o.eye_l.id, [[0, eyeRound()], [1.2, eyeSquint()], [2.4, eyeClosed()], [3.1, eyeClosed()], [3.3, eyeRound()], [3.6, eyeRound()]]),
      morph(o.eye_r.id, [[0, eyeRound()], [1.3, eyeSquint()], [2.5, eyeClosed()], [3.1, eyeClosed()], [3.32, eyeRound()], [3.6, eyeRound()]]),
      track(o.eye_l.id, 'translation.y', [[0, 0], [2.4, 8], [3.1, 10], [3.3, -2, BOUNCE], [3.6, 0]]),
      track(o.eye_r.id, 'translation.y', [[0, 0], [2.5, 8], [3.1, 10], [3.32, -2, BOUNCE], [3.6, 0]]),
      track(o.pupil_l.id, 'translation.y', [[0, 0], [2.0, 6], [3.1, 8], [3.3, 0], [3.6, 0]]),
      track(o.pupil_r.id, 'translation.y', [[0, 0], [2.1, 6], [3.1, 8], [3.32, 0], [3.6, 0]]),
      track(o.pupil_l.id, 'opacity', [[0, 1], [2.3, 0], [3.28, 0], [3.34, 1], [3.6, 1]], 'linear'),
      track(o.pupil_r.id, 'opacity', [[0, 1], [2.4, 0], [3.28, 0], [3.36, 1], [3.6, 1]], 'linear'),
      track(o.glint_l.id, 'opacity', [[0, 1], [1.6, 0], [3.3, 0], [3.4, 1], [3.6, 1]], 'linear'),
      track(o.glint_r.id, 'opacity', [[0, 1], [1.7, 0], [3.3, 0], [3.42, 1], [3.6, 1]], 'linear'),
    ],
  });
}

/* ============================================================
   夸张卡通
   ============================================================ */

/** 爆睁：先缩成点，再炸到超大冲出画布 */
export function createPopEyesScene(): Scene {
  return buildScene({
    name: '爆睁',
    stateName: '爆睁',
    duration: 1.8,
    objects: eyeStack(56, 56, 36, 22, 9),
    tracks: (o) => [
      morph(o.eye_l.id, [[0, eyeRound()], [0.3, eyeWide()], [1.3, eyeWide()], [1.8, eyeRound()]]),
      morph(o.eye_r.id, [[0, eyeRound()], [0.32, eyeWide()], [1.3, eyeWide()], [1.8, eyeRound()]]),
      // anticipation dip to 0.35, then blast to 2.1 — this range is the whole gag
      track(o.eye_l.id, 'scale.x', [[0, 1], [0.16, 0.35, ANTICIPATE], [0.3, 2.1, SNAP], [0.5, 1.7], [1.3, 1.7], [1.8, 1]]),
      track(o.eye_l.id, 'scale.y', [[0, 1], [0.16, 0.35, ANTICIPATE], [0.3, 2.1, SNAP], [0.5, 1.7], [1.3, 1.7], [1.8, 1]]),
      track(o.eye_r.id, 'scale.x', [[0, 1], [0.18, 0.35, ANTICIPATE], [0.32, 2.1, SNAP], [0.52, 1.7], [1.3, 1.7], [1.8, 1]]),
      track(o.eye_r.id, 'scale.y', [[0, 1], [0.18, 0.35, ANTICIPATE], [0.32, 2.1, SNAP], [0.52, 1.7], [1.3, 1.7], [1.8, 1]]),
      // pupils shrink to pinpricks as the eyes blow up
      track(o.pupil_l.id, 'scale.x', [[0, 1], [0.3, 0.4, SNAP], [1.3, 0.45], [1.8, 1]]),
      track(o.pupil_l.id, 'scale.y', [[0, 1], [0.3, 0.4, SNAP], [1.3, 0.45], [1.8, 1]]),
      track(o.pupil_r.id, 'scale.x', [[0, 1], [0.32, 0.4, SNAP], [1.3, 0.45], [1.8, 1]]),
      track(o.pupil_r.id, 'scale.y', [[0, 1], [0.32, 0.4, SNAP], [1.3, 0.45], [1.8, 1]]),
      // jitter on the hold
      track(o.eye_l.id, 'translation.x', [[0.5, -3], [0.7, 3], [0.9, -2], [1.1, 2], [1.3, 0], [1.8, 0]], 'linear'),
      track(o.eye_r.id, 'translation.x', [[0.5, 3], [0.7, -3], [0.9, 2], [1.1, -2], [1.3, 0], [1.8, 0]], 'linear'),
      track(o.glint_l.id, 'opacity', [[0, 1], [0.24, 0], [1.4, 1], [1.8, 1]], 'linear'),
      track(o.glint_r.id, 'opacity', [[0, 1], [0.26, 0], [1.4, 1], [1.8, 1]], 'linear'),
    ],
  });
}

/** 下巴掉了：嘴极度纵向拉长 */
export function createJawDropScene(): Scene {
  return buildScene({
    name: '下巴掉了',
    stateName: '下巴掉了',
    duration: 2.2,
    objects: [
      ...eyeStack(50, 50, 20, 18, 7),
      { name: 'mouth', type: 'pill', x: 100, y: 78, w: 40, h: 26 },
    ],
    tracks: (o) => [
      morph(o.eye_l.id, [[0, eyeRound()], [0.24, eyeWide()], [1.6, eyeWide()], [2.2, eyeRound()]]),
      morph(o.eye_r.id, [[0, eyeRound()], [0.24, eyeWide()], [1.6, eyeWide()], [2.2, eyeRound()]]),
      // the mouth stretches to 2.6x height and hangs there
      track(o.mouth.id, 'scale.y', [[0, 0.5], [0.14, 0.3, ANTICIPATE], [0.42, 2.6, SNAP], [0.62, 2.3], [1.6, 2.3], [2.0, 0.5], [2.2, 0.5]]),
      track(o.mouth.id, 'scale.x', [[0, 1], [0.42, 0.82], [1.6, 0.82], [2.0, 1], [2.2, 1]]),
      // wobble as it settles, like a rubber jaw
      track(o.mouth.id, 'translation.y', [[0.42, 0], [0.58, 6], [0.74, 2], [0.9, 4], [1.6, 4], [2.0, 0], [2.2, 0]]),
      track(o.eye_l.id, 'translation.y', [[0, 0], [0.42, -5, SNAP], [1.6, -5], [2.2, 0]]),
      track(o.eye_r.id, 'translation.y', [[0, 0], [0.42, -5, SNAP], [1.6, -5], [2.2, 0]]),
      track(o.pupil_l.id, 'scale.x', [[0, 1], [0.42, 0.5], [1.6, 0.5], [2.2, 1]]),
      track(o.pupil_r.id, 'scale.x', [[0, 1], [0.42, 0.5], [1.6, 0.5], [2.2, 1]]),
    ],
  });
}

/** 二次反应：小惊 → 停顿 → 大惊（经典卡通桥段） */
export function createDoubleTakeScene(): Scene {
  return buildScene({
    name: '二次反应',
    stateName: '二次反应',
    duration: 2.6,
    objects: eyeStack(54, 54, 36, 22, 9),
    tracks: (o) => [
      // beat 1: a small flinch. beat 2 (after a dead pause): the real explosion.
      morph(o.eye_l.id, [[0, eyeRound()], [0.2, eyeWide()], [0.5, eyeRound()], [1.1, eyeRound()], [1.3, eyeWide()], [2.2, eyeWide()], [2.6, eyeRound()]]),
      morph(o.eye_r.id, [[0, eyeRound()], [0.2, eyeWide()], [0.5, eyeRound()], [1.1, eyeRound()], [1.32, eyeWide()], [2.2, eyeWide()], [2.6, eyeRound()]]),
      track(o.eye_l.id, 'scale.x', [[0, 1], [0.2, 1.2, SNAP], [0.5, 1], [1.1, 1], [1.2, 0.5, ANTICIPATE], [1.34, 2.0, SNAP], [1.6, 1.6], [2.2, 1.6], [2.6, 1]]),
      track(o.eye_l.id, 'scale.y', [[0, 1], [0.2, 1.2, SNAP], [0.5, 1], [1.1, 1], [1.2, 0.5, ANTICIPATE], [1.34, 2.0, SNAP], [1.6, 1.6], [2.2, 1.6], [2.6, 1]]),
      track(o.eye_r.id, 'scale.x', [[0, 1], [0.2, 1.2, SNAP], [0.5, 1], [1.1, 1], [1.2, 0.5, ANTICIPATE], [1.36, 2.0, SNAP], [1.62, 1.6], [2.2, 1.6], [2.6, 1]]),
      track(o.eye_r.id, 'scale.y', [[0, 1], [0.2, 1.2, SNAP], [0.5, 1], [1.1, 1], [1.2, 0.5, ANTICIPATE], [1.36, 2.0, SNAP], [1.62, 1.6], [2.2, 1.6], [2.6, 1]]),
      // recoil backwards on the big take
      track(o.eye_l.id, 'translation.y', [[1.1, 0], [1.34, -10, SNAP], [1.7, -6], [2.2, -6], [2.6, 0]]),
      track(o.eye_r.id, 'translation.y', [[1.1, 0], [1.36, -10, SNAP], [1.72, -6], [2.2, -6], [2.6, 0]]),
      track(o.pupil_l.id, 'scale.x', [[1.1, 1], [1.34, 0.35], [2.2, 0.4], [2.6, 1]]),
      track(o.pupil_r.id, 'scale.x', [[1.1, 1], [1.36, 0.35], [2.2, 0.4], [2.6, 1]]),
    ],
  });
}

/** 弹跳压扁：落地压成饼、起跳拉成条 */
export function createSquashBounceScene(): Scene {
  return buildScene({
    name: '弹跳压扁',
    stateName: '弹跳',
    duration: 1.6,
    objects: eyeStack(52, 52, 24, 20, 8),
    tracks: (o) => {
      // classic bounce: stretch going up, squash on impact
      const y: import('./builder').KF[] = [[0, 0], [0.34, 52, 'easeIn'], [0.4, 56], [0.5, 52], [0.84, 0, 'easeOut'], [1.18, 52, 'easeIn'], [1.24, 56], [1.34, 52], [1.6, 12]];
      const sx: import('./builder').KF[] = [[0, 0.82], [0.28, 0.8], [0.4, 1.5], [0.52, 0.92], [0.8, 0.82], [1.12, 0.8], [1.24, 1.5], [1.36, 0.92], [1.6, 0.86]];
      const sy: import('./builder').KF[] = [[0, 1.25], [0.28, 1.3], [0.4, 0.45], [0.52, 1.1], [0.8, 1.25], [1.12, 1.3], [1.24, 0.45], [1.36, 1.1], [1.6, 1.2]];
      return [
        track(o.eye_l.id, 'translation.y', y),
        track(o.eye_r.id, 'translation.y', y),
        track(o.pupil_l.id, 'translation.y', y),
        track(o.pupil_r.id, 'translation.y', y),
        track(o.glint_l.id, 'translation.y', y),
        track(o.glint_r.id, 'translation.y', y),
        track(o.eye_l.id, 'scale.x', sx),
        track(o.eye_l.id, 'scale.y', sy),
        track(o.eye_r.id, 'scale.x', sx),
        track(o.eye_r.id, 'scale.y', sy),
      ];
    },
  });
}

/** 眼珠飞出：瞳孔冲出眼眶再弹回 */
export function createEyeballPopScene(): Scene {
  return buildScene({
    name: '眼珠飞出',
    stateName: '眼珠飞出',
    duration: 2.0,
    objects: eyeStack(54, 54, 38, 24, 10),
    tracks: (o) => [
      morph(o.eye_l.id, [[0, eyeRound()], [0.3, eyeWide()], [1.4, eyeWide()], [2.0, eyeRound()]]),
      morph(o.eye_r.id, [[0, eyeRound()], [0.3, eyeWide()], [1.4, eyeWide()], [2.0, eyeRound()]]),
      // pupils shoot forward (scale up + travel), then snap back with a wobble
      track(o.pupil_l.id, 'scale.x', [[0, 1], [0.16, 0.7, ANTICIPATE], [0.4, 2.2, SNAP], [0.9, 2.0], [1.4, 1.1], [1.55, 0.9], [1.7, 1], [2.0, 1]]),
      track(o.pupil_l.id, 'scale.y', [[0, 1], [0.16, 0.7, ANTICIPATE], [0.4, 2.2, SNAP], [0.9, 2.0], [1.4, 1.1], [1.55, 0.9], [1.7, 1], [2.0, 1]]),
      track(o.pupil_r.id, 'scale.x', [[0, 1], [0.18, 0.7, ANTICIPATE], [0.42, 2.2, SNAP], [0.92, 2.0], [1.4, 1.1], [1.55, 0.9], [1.7, 1], [2.0, 1]]),
      track(o.pupil_r.id, 'scale.y', [[0, 1], [0.18, 0.7, ANTICIPATE], [0.42, 2.2, SNAP], [0.92, 2.0], [1.4, 1.1], [1.55, 0.9], [1.7, 1], [2.0, 1]]),
      track(o.pupil_l.id, 'translation.y', [[0, 0], [0.4, 10, SNAP], [0.9, 8], [1.4, 0], [2.0, 0]]),
      track(o.pupil_r.id, 'translation.y', [[0, 0], [0.42, 10, SNAP], [0.92, 8], [1.4, 0], [2.0, 0]]),
      track(o.glint_l.id, 'scale.x', [[0, 1], [0.4, 1.9], [1.4, 1], [2.0, 1]]),
      track(o.glint_r.id, 'scale.x', [[0, 1], [0.42, 1.9], [1.4, 1], [2.0, 1]]),
      track(o.glint_l.id, 'translation.y', [[0, 0], [0.4, 12], [1.4, 0], [2.0, 0]]),
      track(o.glint_r.id, 'translation.y', [[0, 0], [0.42, 12], [1.4, 0], [2.0, 0]]),
    ],
  });
}

/** 抖成残影：高频抖动 + 横向拉伸模糊（smear） */
export function createVibrateScene(): Scene {
  return buildScene({
    name: '抖成残影',
    stateName: '抖动',
    duration: 1.4,
    objects: eyeStack(52, 52, 40, 20, 8),
    tracks: (o) => [
      morph(o.eye_l.id, [[0, eyeRound()], [0.2, eyeWobble()], [0.7, eyeRound()], [1.4, eyeRound()]]),
      morph(o.eye_r.id, [[0, eyeRound()], [0.22, eyeWobble()], [0.72, eyeRound()], [1.4, eyeRound()]]),
      // horizontal stretch during the shake fakes motion blur on a 1-bit screen
      track(o.eye_l.id, 'scale.x', [[0, 1], [0.2, 1.55], [0.8, 1.35], [1.1, 1], [1.4, 1]]),
      track(o.eye_r.id, 'scale.x', [[0, 1], [0.2, 1.55], [0.8, 1.35], [1.1, 1], [1.4, 1]]),
      track(o.eye_l.id, 'scale.y', [[0, 1], [0.2, 0.8], [0.8, 0.88], [1.1, 1], [1.4, 1]]),
      track(o.eye_r.id, 'scale.y', [[0, 1], [0.2, 0.8], [0.8, 0.88], [1.1, 1], [1.4, 1]]),
      track(o.eye_l.id, 'translation.x', oscillate(1.4, 14, -5, 5), 'linear'),
      track(o.eye_r.id, 'translation.x', oscillate(1.4, 14, 5, -5), 'linear'),
      track(o.pupil_l.id, 'translation.x', oscillate(1.4, 14, -7, 7), 'linear'),
      track(o.pupil_r.id, 'translation.x', oscillate(1.4, 14, 7, -7), 'linear'),
      track(o.pupil_l.id, 'scale.x', [[0, 1], [0.2, 1.6], [1.1, 1], [1.4, 1]]),
      track(o.pupil_r.id, 'scale.x', [[0, 1], [0.2, 1.6], [1.1, 1], [1.4, 1]]),
      track(o.glint_l.id, 'opacity', [[0, 1], [0.2, 0.35], [1.1, 1], [1.4, 1]], 'linear'),
      track(o.glint_r.id, 'opacity', [[0, 1], [0.2, 0.35], [1.1, 1], [1.4, 1]], 'linear'),
    ],
  });
}

/** 怒气冲天：眼形变尖 + 剧烈膨胀 + 闪电 */
export function createRageScene(): Scene {
  return buildScene({
    name: '怒气冲天',
    stateName: '怒气',
    duration: 2.0,
    objects: [
      ...eyeStack(56, 50, 40, 20, 8),
      { name: 'bolt_l', type: 'bolt', x: 22, y: 12, w: 22, h: 32, asPath: true, props: { opacity: 0 } },
      { name: 'bolt_r', type: 'bolt', x: 196, y: 12, w: 22, h: 32, asPath: true, props: { opacity: 0 } },
    ],
    tracks: (o) => [
      morph(o.eye_l.id, [[0, eyeRound()], [0.22, eyeAngry(), SNAP], [1.5, eyeAngry()], [2.0, eyeRound()]]),
      morph(o.eye_r.id, [[0, eyeRound()], [0.22, eyeAngry(), SNAP], [1.5, eyeAngry()], [2.0, eyeRound()]]),
      // swell in pulses like it's about to burst
      track(o.eye_l.id, 'scale.x', [[0, 1], [0.12, 0.8, ANTICIPATE], [0.26, 1.45, SNAP], [0.5, 1.2], [0.8, 1.5], [1.1, 1.22], [1.4, 1.52], [1.5, 1.3], [2.0, 1]]),
      track(o.eye_l.id, 'scale.y', [[0, 1], [0.12, 0.8, ANTICIPATE], [0.26, 1.45, SNAP], [0.5, 1.2], [0.8, 1.5], [1.1, 1.22], [1.4, 1.52], [1.5, 1.3], [2.0, 1]]),
      track(o.eye_r.id, 'scale.x', [[0, 1], [0.12, 0.8, ANTICIPATE], [0.28, 1.45, SNAP], [0.52, 1.2], [0.82, 1.5], [1.12, 1.22], [1.42, 1.52], [1.5, 1.3], [2.0, 1]]),
      track(o.eye_r.id, 'scale.y', [[0, 1], [0.12, 0.8, ANTICIPATE], [0.28, 1.45, SNAP], [0.52, 1.2], [0.82, 1.5], [1.12, 1.22], [1.42, 1.52], [1.5, 1.3], [2.0, 1]]),
      track(o.eye_l.id, 'translation.x', oscillate(2.0, 10, -3, 3), 'linear'),
      track(o.eye_r.id, 'translation.x', oscillate(2.0, 10, 3, -3), 'linear'),
      track(o.pupil_l.id, 'scale.y', [[0, 1], [0.26, 0.45], [1.5, 0.5], [2.0, 1]]),
      track(o.pupil_r.id, 'scale.y', [[0, 1], [0.28, 0.45], [1.5, 0.5], [2.0, 1]]),
      track(o.glint_l.id, 'opacity', [[0, 1], [0.2, 0], [1.6, 0], [2.0, 1]], 'linear'),
      track(o.glint_r.id, 'opacity', [[0, 1], [0.2, 0], [1.6, 0], [2.0, 1]], 'linear'),
      // hard-cut flashes; fades would be eaten by the 1-bit threshold
      track(o.bolt_l.id, 'opacity', [[0.24, 0], [0.3, 1], [0.46, 0], [0.7, 1], [0.86, 0], [1.2, 1], [1.36, 0], [2.0, 0]], 'linear'),
      track(o.bolt_r.id, 'opacity', [[0.3, 0], [0.36, 1], [0.52, 0], [0.76, 1], [0.92, 0], [1.26, 1], [1.42, 0], [2.0, 0]], 'linear'),
    ],
  });
}

/** 委屈到爆哭：眼形垮掉 + 泪水喷射 */
export function createBawlScene(): Scene {
  return buildScene({
    name: '爆哭',
    stateName: '爆哭',
    duration: 2.0,
    objects: [
      ...eyeStack(54, 54, 34, 22, 9),
      { name: 'tear_l', type: 'teardrop', x: 56, y: 84, w: 16, h: 24, asPath: true, props: { opacity: 0 } },
      { name: 'tear_r', type: 'teardrop', x: 168, y: 84, w: 16, h: 24, asPath: true, props: { opacity: 0 } },
      { name: 'mouth', type: 'ellipse', x: 100, y: 100, w: 40, h: 26 },
    ],
    tracks: (o) => [
      // eyes collapse into sad slits, then squeeze shut
      morph(o.eye_l.id, [[0, eyeRound()], [0.24, eyeSad(), SNAP], [0.6, eyeClosed()], [1.6, eyeClosed()], [2.0, eyeRound()]]),
      morph(o.eye_r.id, [[0, eyeRound()], [0.26, eyeSad(), SNAP], [0.62, eyeClosed()], [1.6, eyeClosed()], [2.0, eyeRound()]]),
      track(o.pupil_l.id, 'opacity', [[0, 1], [0.5, 0], [1.7, 0], [2.0, 1]], 'linear'),
      track(o.pupil_r.id, 'opacity', [[0, 1], [0.52, 0], [1.7, 0], [2.0, 1]], 'linear'),
      track(o.glint_l.id, 'opacity', [[0, 1], [0.4, 0], [1.7, 0], [2.0, 1]], 'linear'),
      track(o.glint_r.id, 'opacity', [[0, 1], [0.42, 0], [1.7, 0], [2.0, 1]], 'linear'),
      // tears jet outward and downward, twice per loop
      track(o.tear_l.id, 'opacity', [[0.5, 0], [0.6, 1], [1.0, 1], [1.05, 0], [1.15, 1], [1.6, 1], [1.7, 0], [2.0, 0]], 'linear'),
      track(o.tear_l.id, 'translation.x', [[0.6, 0], [1.0, -26], [1.05, 0], [1.6, -26], [2.0, -26]], 'linear'),
      track(o.tear_l.id, 'translation.y', [[0.6, 0], [1.0, 20], [1.05, 0], [1.6, 20], [2.0, 20]], 'easeIn'),
      track(o.tear_r.id, 'opacity', [[0.5, 0], [0.6, 1], [1.0, 1], [1.05, 0], [1.15, 1], [1.6, 1], [1.7, 0], [2.0, 0]], 'linear'),
      track(o.tear_r.id, 'translation.x', [[0.6, 0], [1.0, 26], [1.05, 0], [1.6, 26], [2.0, 26]], 'linear'),
      track(o.tear_r.id, 'translation.y', [[0.6, 0], [1.0, 20], [1.05, 0], [1.6, 20], [2.0, 20]], 'easeIn'),
      // wailing mouth
      track(o.mouth.id, 'scale.y', [[0, 0.4], [0.3, 1.9, SNAP], [0.7, 1.5], [1.1, 1.9], [1.5, 1.5], [1.9, 0.4], [2.0, 0.4]]),
      track(o.mouth.id, 'scale.x', [[0, 0.8], [0.3, 1.15], [1.5, 1.05], [2.0, 0.8]]),
    ],
  });
}

/** 得意到飞起：眯眼 + 上浮 + 反复挑眉式弹动 */
export function createSmugFloatScene(): Scene {
  return buildScene({
    name: '得意飞起',
    stateName: '得意',
    duration: 2.4,
    objects: [
      ...eyeStack(56, 52, 40, 20, 8),
      { name: 'brow_l', type: 'trapezoid', x: 46, y: 22, w: 54, h: 12, asPath: true },
      { name: 'brow_r', type: 'trapezoid', x: 140, y: 22, w: 54, h: 12, asPath: true },
    ],
    tracks: (o) => [
      morph(o.eye_l.id, [[0, eyeRound()], [0.4, eyeUp()], [1.9, eyeUp()], [2.4, eyeRound()]]),
      morph(o.eye_r.id, [[0, eyeRound()], [0.42, eyeUp()], [1.9, eyeUp()], [2.4, eyeRound()]]),
      // float upward with a lazy bob
      track(o.eye_l.id, 'translation.y', [[0, 0], [0.4, -8, BOUNCE], [1.1, -4], [1.9, -8], [2.4, 0]]),
      track(o.eye_r.id, 'translation.y', [[0, 0], [0.42, -8, BOUNCE], [1.12, -4], [1.9, -8], [2.4, 0]]),
      track(o.pupil_l.id, 'translation.y', [[0, 0], [0.4, -12], [1.9, -12], [2.4, 0]]),
      track(o.pupil_r.id, 'translation.y', [[0, 0], [0.42, -12], [1.9, -12], [2.4, 0]]),
      track(o.glint_l.id, 'opacity', [[0, 1], [0.4, 0], [1.9, 0], [2.4, 1]], 'linear'),
      track(o.glint_r.id, 'opacity', [[0, 1], [0.42, 0], [1.9, 0], [2.4, 1]], 'linear'),
      // brows waggle twice — the "heh heh" beat
      track(o.brow_l.id, 'translation.y', [[0, 0], [0.4, -10, SNAP], [0.7, -4], [1.0, -10], [1.3, -4], [1.9, -10], [2.4, 0]]),
      track(o.brow_r.id, 'translation.y', [[0, 0], [0.42, -10, SNAP], [0.72, -4], [1.02, -10], [1.32, -4], [1.9, -10], [2.4, 0]]),
      track(o.brow_l.id, 'rotation.angle', [[0, 0], [0.4, -14], [1.9, -14], [2.4, 0]]),
      track(o.brow_r.id, 'rotation.angle', [[0, 0], [0.42, 14], [1.9, 14], [2.4, 0]]),
    ],
  });
}
