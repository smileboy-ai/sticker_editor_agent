import { Scene } from '../model/schema';
import {
  ANTICIPATE,
  BOUNCE,
  CANVAS,
  SNAP,
  buildScene,
  eyeStack,
  morph,
  oscillate,
  track,
} from './builder';
import {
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
 * Second batch of cute expressions. Each one leans on a different mechanism so
 * they don't all read as "same animation, different eye shape":
 * asymmetry, hold timing, pupil travel, overshoot, or accessory choreography.
 */

const MID = CANVAS.w / 2;

/* ============================================================
   羞涩 / 温柔
   ============================================================ */

/** 捂脸羞：眼睛弯起 + 腮红涨到最大 + 左右小幅摇 */
export function createBashfulScene(): Scene {
  return buildScene({
    name: '捂脸羞',
    stateName: '羞',
    duration: 2.6,
    objects: [
      ...eyeStack(58, 50, 34, 20, 8),
      { name: 'blush_l', type: 'ellipse', x: 14, y: 84, w: 40, h: 17, props: { opacity: 0 } },
      { name: 'blush_r', type: 'ellipse', x: 202, y: 84, w: 40, h: 17, props: { opacity: 0 } },
    ],
    tracks: (o) => [
      morph(o.eye_l.id, [[0, eyeRound()], [0.6, eyeHappy(), BOUNCE], [2.0, eyeHappy()], [2.6, eyeRound()]]),
      morph(o.eye_r.id, [[0, eyeRound()], [0.64, eyeHappy(), BOUNCE], [2.0, eyeHappy()], [2.6, eyeRound()]]),
      track(o.pupil_l.id, 'opacity', [[0, 1], [0.55, 0], [2.1, 0], [2.6, 1]], 'linear'),
      track(o.pupil_r.id, 'opacity', [[0, 1], [0.58, 0], [2.1, 0], [2.6, 1]], 'linear'),
      track(o.glint_l.id, 'opacity', [[0, 1], [0.5, 0], [2.1, 0], [2.6, 1]], 'linear'),
      track(o.glint_r.id, 'opacity', [[0, 1], [0.52, 0], [2.1, 0], [2.6, 1]], 'linear'),
      // blush swells past full then settles — the overshoot is the shy beat
      track(o.blush_l.id, 'opacity', [[0.2, 0], [0.8, 1], [2.1, 1], [2.55, 0]]),
      track(o.blush_r.id, 'opacity', [[0.2, 0], [0.8, 1], [2.1, 1], [2.55, 0]]),
      track(o.blush_l.id, 'scale.x', [[0.8, 0.7], [1.1, 1.25, BOUNCE], [1.5, 1.05], [2.1, 1.05]]),
      track(o.blush_r.id, 'scale.x', [[0.8, 0.7], [1.1, 1.25, BOUNCE], [1.5, 1.05], [2.1, 1.05]]),
      track(o.eye_l.id, 'translation.x', oscillate(2.6, 2, -4, 4)),
      track(o.eye_r.id, 'translation.x', oscillate(2.6, 2, -4, 4)),
    ],
  });
}

/** 满足：眼睛长时间弯着，只有极慢的呼吸 */
export function createContentScene(): Scene {
  return buildScene({
    name: '满足',
    stateName: '满足',
    duration: 3.6,
    objects: [
      ...eyeStack(60, 46, 36, 18, 7),
      { name: 'mouth', type: 'arc', x: 112, y: 92, w: 34, h: 15, asPath: true, props: { flipV: true } },
    ],
    tracks: (o) => [
      morph(o.eye_l.id, [[0, eyeHappy()], [1.8, eyeSquint()], [3.6, eyeHappy()]]),
      morph(o.eye_r.id, [[0, eyeHappy()], [1.85, eyeSquint()], [3.6, eyeHappy()]]),
      track(o.pupil_l.id, 'opacity', [[0, 0], [3.6, 0]], 'linear'),
      track(o.pupil_r.id, 'opacity', [[0, 0], [3.6, 0]], 'linear'),
      track(o.glint_l.id, 'opacity', [[0, 0], [3.6, 0]], 'linear'),
      track(o.glint_r.id, 'opacity', [[0, 0], [3.6, 0]], 'linear'),
      // very slow, low amplitude: a face at rest but not dead
      track(o.eye_l.id, 'scale.y', [[0, 1], [1.8, 0.88], [3.6, 1]]),
      track(o.eye_r.id, 'scale.y', [[0, 1], [1.8, 0.88], [3.6, 1]]),
      track(o.mouth.id, 'scale.x', [[0, 1], [1.8, 1.12], [3.6, 1]]),
      track(o.eye_l.id, 'translation.y', [[0, 0], [1.8, 2], [3.6, 0]]),
      track(o.eye_r.id, 'translation.y', [[0, 0], [1.8, 2], [3.6, 0]]),
    ],
  });
}

/** 被夸奖：眼睛变心 + 腮红 + 整体轻抬 */
export function createPraisedScene(): Scene {
  return buildScene({
    name: '被夸奖',
    stateName: '被夸奖',
    duration: 2.0,
    objects: [
      ...eyeStack(60, 52, 34, 18, 7),
      { name: 'blush_l', type: 'ellipse', x: 18, y: 86, w: 36, h: 15, props: { opacity: 0 } },
      { name: 'blush_r', type: 'ellipse', x: 202, y: 86, w: 36, h: 15, props: { opacity: 0 } },
      { name: 'spark', type: 'burst', x: 118, y: 6, w: 22, h: 22, asPath: true, props: { opacity: 0 } },
    ],
    tracks: (o) => [
      morph(o.eye_l.id, [[0, eyeRound()], [0.3, eyeHeart(), BOUNCE], [1.6, eyeHeart()], [2.0, eyeRound()]]),
      morph(o.eye_r.id, [[0, eyeRound()], [0.3, eyeHeart(), BOUNCE], [1.6, eyeHeart()], [2.0, eyeRound()]]),
      track(o.pupil_l.id, 'opacity', [[0, 1], [0.28, 0], [1.7, 0], [2.0, 1]], 'linear'),
      track(o.pupil_r.id, 'opacity', [[0, 1], [0.28, 0], [1.7, 0], [2.0, 1]], 'linear'),
      track(o.glint_l.id, 'opacity', [[0, 1], [0.26, 0], [1.7, 0], [2.0, 1]], 'linear'),
      track(o.glint_r.id, 'opacity', [[0, 1], [0.26, 0], [1.7, 0], [2.0, 1]], 'linear'),
      track(o.eye_l.id, 'translation.y', [[0, 0], [0.3, -7, SNAP], [1.6, -5], [2.0, 0]]),
      track(o.eye_r.id, 'translation.y', [[0, 0], [0.3, -7, SNAP], [1.6, -5], [2.0, 0]]),
      track(o.blush_l.id, 'opacity', [[0.1, 0], [0.6, 0.95], [1.7, 0.95], [1.95, 0]]),
      track(o.blush_r.id, 'opacity', [[0.1, 0], [0.6, 0.95], [1.7, 0.95], [1.95, 0]]),
      track(o.spark.id, 'opacity', [[0.1, 0], [0.26, 1], [0.7, 0]]),
      track(o.spark.id, 'scale.x', [[0.1, 0.4], [0.7, 1.5]], 'easeOut'),
      track(o.spark.id, 'scale.y', [[0.1, 0.4], [0.7, 1.5]], 'easeOut'),
    ],
  });
}

/* ============================================================
   好奇 / 互动
   ============================================================ */

/** 偷看：一只眼半开，瞳孔溜到一侧 */
export function createPeekScene(): Scene {
  return buildScene({
    name: '偷看',
    stateName: '偷看',
    duration: 3.0,
    objects: eyeStack(58, 52, 34, 22, 9),
    tracks: (o) => [
      // left eye stays shut, right cracks open — asymmetry does the work
      morph(o.eye_l.id, [[0, eyeClosed()], [0.6, eyeClosed()], [1.2, eyeSquint()], [2.4, eyeSquint()], [3.0, eyeClosed()]]),
      morph(o.eye_r.id, [[0, eyeClosed()], [0.5, eyeSquint()], [1.0, eyeWide(), BOUNCE], [2.4, eyeWide()], [3.0, eyeClosed()]]),
      track(o.pupil_l.id, 'opacity', [[0, 0], [1.2, 0.6], [2.4, 0.6], [3.0, 0]], 'linear'),
      track(o.pupil_r.id, 'opacity', [[0, 0], [0.9, 1], [2.4, 1], [3.0, 0]], 'linear'),
      // pupil slides to the far side, holds, then darts back
      track(o.pupil_r.id, 'translation.x', [[0.9, 0], [1.5, 13, SNAP], [2.2, 13], [2.5, -4], [3.0, 0]]),
      track(o.pupil_l.id, 'translation.x', [[1.2, 0], [1.5, 9], [2.2, 9], [2.5, -2], [3.0, 0]]),
      track(o.glint_r.id, 'opacity', [[0, 0], [1.0, 1], [2.4, 1], [3.0, 0]], 'linear'),
      track(o.glint_r.id, 'translation.x', [[0.9, 0], [1.5, 13], [2.2, 13], [3.0, 0]]),
      track(o.glint_l.id, 'opacity', [[0, 0], [3.0, 0]], 'linear'),
    ],
  });
}

/** 期待：大眼 + 瞳孔放大 + 小幅快跳 */
export function createEagerScene(): Scene {
  return buildScene({
    name: '期待',
    stateName: '期待',
    duration: 1.6,
    objects: [
      ...eyeStack(62, 58, 30, 28, 11),
      { name: 'mouth', type: 'ellipse', x: 118, y: 98, w: 20, h: 14 },
    ],
    tracks: (o) => [
      morph(o.eye_l.id, [[0, eyeRound()], [0.24, eyeWide(), BOUNCE], [1.6, eyeWide()]]),
      morph(o.eye_r.id, [[0, eyeRound()], [0.24, eyeWide(), BOUNCE], [1.6, eyeWide()]]),
      track(o.pupil_l.id, 'scale.x', [[0, 1], [0.24, 1.28, BOUNCE], [1.6, 1.28]]),
      track(o.pupil_l.id, 'scale.y', [[0, 1], [0.24, 1.28, BOUNCE], [1.6, 1.28]]),
      track(o.pupil_r.id, 'scale.x', [[0, 1], [0.24, 1.28, BOUNCE], [1.6, 1.28]]),
      track(o.pupil_r.id, 'scale.y', [[0, 1], [0.24, 1.28, BOUNCE], [1.6, 1.28]]),
      // quick eager hops, tighter than a normal bob
      track(o.eye_l.id, 'translation.y', oscillate(1.6, 4, 0, -7), SNAP),
      track(o.eye_r.id, 'translation.y', oscillate(1.6, 4, 0, -7), SNAP),
      track(o.pupil_l.id, 'translation.y', oscillate(1.6, 4, 0, -7)),
      track(o.pupil_r.id, 'translation.y', oscillate(1.6, 4, 0, -7)),
      track(o.glint_l.id, 'translation.y', oscillate(1.6, 4, 0, -7)),
      track(o.glint_r.id, 'translation.y', oscillate(1.6, 4, 0, -7)),
      track(o.mouth.id, 'scale.y', oscillate(1.6, 4, 0.7, 1.5)),
    ],
  });
}

/** 发现：瞳孔快速扫视后猛地定住 + 星星迸出 */
export function createSpotScene(): Scene {
  return buildScene({
    name: '发现',
    stateName: '发现',
    duration: 2.4,
    objects: [
      ...eyeStack(58, 54, 34, 22, 9),
      { name: 'star_l', type: 'star', x: 20, y: 12, w: 20, h: 18, asPath: true, props: { opacity: 0 } },
      { name: 'star_r', type: 'star', x: 216, y: 12, w: 20, h: 18, asPath: true, props: { opacity: 0 } },
    ],
    tracks: (o) => [
      // scan, then a hard stop — the freeze is what reads as "spotted it"
      track(o.pupil_l.id, 'translation.x', [[0, 0], [0.2, -11], [0.4, 9], [0.6, -7], [0.8, 0, SNAP], [2.4, 0]], 'linear'),
      track(o.pupil_r.id, 'translation.x', [[0, 0], [0.2, -11], [0.4, 9], [0.6, -7], [0.8, 0, SNAP], [2.4, 0]], 'linear'),
      track(o.glint_l.id, 'translation.x', [[0, 0], [0.2, -11], [0.4, 9], [0.6, -7], [0.8, 0], [2.4, 0]], 'linear'),
      track(o.glint_r.id, 'translation.x', [[0, 0], [0.2, -11], [0.4, 9], [0.6, -7], [0.8, 0], [2.4, 0]], 'linear'),
      morph(o.eye_l.id, [[0, eyeRound()], [0.8, eyeWide(), SNAP], [2.0, eyeWide()], [2.4, eyeRound()]]),
      morph(o.eye_r.id, [[0, eyeRound()], [0.8, eyeWide(), SNAP], [2.0, eyeWide()], [2.4, eyeRound()]]),
      track(o.eye_l.id, 'scale.x', [[0, 1], [0.7, 0.88, ANTICIPATE], [0.86, 1.24, SNAP], [1.1, 1.1], [2.4, 1]]),
      track(o.eye_r.id, 'scale.x', [[0, 1], [0.7, 0.88, ANTICIPATE], [0.86, 1.24, SNAP], [1.1, 1.1], [2.4, 1]]),
      track(o.star_l.id, 'opacity', [[0.8, 0], [0.95, 1], [1.5, 0]]),
      track(o.star_r.id, 'opacity', [[0.84, 0], [1.0, 1], [1.55, 0]]),
      track(o.star_l.id, 'rotation.angle', [[0.8, -30], [1.5, 20]], 'easeOut'),
      track(o.star_r.id, 'rotation.angle', [[0.84, 30], [1.55, -20]], 'easeOut'),
    ],
  });
}

/** 打招呼：笑眼 + 整体左右摆动，像挥手 */
export function createGreetScene(): Scene {
  return buildScene({
    name: '打招呼',
    stateName: '打招呼',
    duration: 1.8,
    objects: [
      ...eyeStack(58, 48, 36, 18, 7),
      { name: 'mouth', type: 'arc', x: 108, y: 94, w: 42, h: 18, asPath: true, props: { flipV: true } },
    ],
    tracks: (o) => [
      morph(o.eye_l.id, [[0, eyeRound()], [0.3, eyeHappy(), BOUNCE], [1.8, eyeHappy()]]),
      morph(o.eye_r.id, [[0, eyeRound()], [0.3, eyeHappy(), BOUNCE], [1.8, eyeHappy()]]),
      track(o.pupil_l.id, 'opacity', [[0, 1], [0.3, 0], [1.8, 0]], 'linear'),
      track(o.pupil_r.id, 'opacity', [[0, 1], [0.3, 0], [1.8, 0]], 'linear'),
      track(o.glint_l.id, 'opacity', [[0, 1], [0.28, 0], [1.8, 0]], 'linear'),
      track(o.glint_r.id, 'opacity', [[0, 1], [0.28, 0], [1.8, 0]], 'linear'),
      // tilt-sway: rotation plus lateral shift reads as a friendly wave
      track(o.eye_l.id, 'rotation.angle', oscillate(1.8, 3, -8, 8)),
      track(o.eye_r.id, 'rotation.angle', oscillate(1.8, 3, -8, 8)),
      track(o.eye_l.id, 'translation.x', oscillate(1.8, 3, -6, 6)),
      track(o.eye_r.id, 'translation.x', oscillate(1.8, 3, -6, 6)),
      track(o.mouth.id, 'translation.x', oscillate(1.8, 3, -4, 4)),
      track(o.mouth.id, 'scale.x', [[0, 0.8], [0.3, 1.15, BOUNCE], [1.8, 1.15]]),
    ],
  });
}

/** 困惑：左右眼形状不同 + 歪头 + 瞳孔上瞟 */
export function createPuzzledScene(): Scene {
  return buildScene({
    name: '困惑',
    stateName: '困惑',
    duration: 2.8,
    objects: [
      ...eyeStack(58, 54, 34, 22, 9),
      { name: 'mark', type: 'crescent', x: 214, y: 14, w: 20, h: 30, asPath: true, props: { opacity: 0 } },
    ],
    tracks: (o) => [
      morph(o.eye_l.id, [[0, eyeRound()], [0.6, eyeWide()], [2.2, eyeWide()], [2.8, eyeRound()]]),
      morph(o.eye_r.id, [[0, eyeRound()], [0.6, eyeSquint()], [2.2, eyeSquint()], [2.8, eyeRound()]]),
      // head tilt: both eyes rotate the same way but shift opposite
      track(o.eye_l.id, 'rotation.angle', [[0, 0], [0.6, -11, BOUNCE], [2.2, -11], [2.8, 0]]),
      track(o.eye_r.id, 'rotation.angle', [[0, 0], [0.6, -11, BOUNCE], [2.2, -11], [2.8, 0]]),
      track(o.eye_l.id, 'translation.y', [[0, 0], [0.6, 6], [2.2, 6], [2.8, 0]]),
      track(o.eye_r.id, 'translation.y', [[0, 0], [0.6, -6], [2.2, -6], [2.8, 0]]),
      track(o.pupil_l.id, 'translation.y', [[0, 0], [0.9, -6], [2.2, -6], [2.8, 0]]),
      track(o.pupil_r.id, 'translation.y', [[0, 0], [0.9, -8], [2.2, -8], [2.8, 0]]),
      track(o.pupil_l.id, 'translation.x', [[0, 0], [0.9, 5], [2.2, 5], [2.8, 0]]),
      track(o.mark.id, 'opacity', [[0.5, 0], [0.9, 1], [2.3, 1], [2.7, 0]]),
      track(o.mark.id, 'rotation.angle', [[0.9, -10], [1.6, 10], [2.3, -10]]),
      track(o.mark.id, 'scale.x', [[0.5, 0.4], [0.9, 1, BOUNCE]]),
      track(o.mark.id, 'scale.y', [[0.5, 0.4], [0.9, 1, BOUNCE]]),
    ],
  });
}

/* ============================================================
   活泼 / 高能
   ============================================================ */

/** 惊喜：预备一缩，然后炸成星星眼 */
export function createDelightScene(): Scene {
  return buildScene({
    name: '惊喜',
    stateName: '惊喜',
    duration: 2.0,
    objects: eyeStack(60, 56, 32, 20, 8),
    tracks: (o) => [
      morph(o.eye_l.id, [[0, eyeRound()], [0.16, eyeRound()], [0.34, eyeSparkle(), SNAP], [1.5, eyeSparkle()], [2.0, eyeRound()]]),
      morph(o.eye_r.id, [[0, eyeRound()], [0.18, eyeRound()], [0.36, eyeSparkle(), SNAP], [1.5, eyeSparkle()], [2.0, eyeRound()]]),
      track(o.eye_l.id, 'scale.x', [[0, 1], [0.16, 0.62, ANTICIPATE], [0.34, 1.5, SNAP], [0.6, 1.2], [1.5, 1.2], [2.0, 1]]),
      track(o.eye_l.id, 'scale.y', [[0, 1], [0.16, 0.62, ANTICIPATE], [0.34, 1.5, SNAP], [0.6, 1.2], [1.5, 1.2], [2.0, 1]]),
      track(o.eye_r.id, 'scale.x', [[0, 1], [0.18, 0.62, ANTICIPATE], [0.36, 1.5, SNAP], [0.62, 1.2], [1.5, 1.2], [2.0, 1]]),
      track(o.eye_r.id, 'scale.y', [[0, 1], [0.18, 0.62, ANTICIPATE], [0.36, 1.5, SNAP], [0.62, 1.2], [1.5, 1.2], [2.0, 1]]),
      track(o.eye_l.id, 'rotation.angle', [[0.34, -14], [1.5, 14], [2.0, 0]]),
      track(o.eye_r.id, 'rotation.angle', [[0.36, 14], [1.5, -14], [2.0, 0]]),
      track(o.pupil_l.id, 'opacity', [[0, 1], [0.3, 0], [1.6, 0], [2.0, 1]], 'linear'),
      track(o.pupil_r.id, 'opacity', [[0, 1], [0.32, 0], [1.6, 0], [2.0, 1]], 'linear'),
      track(o.glint_l.id, 'opacity', [[0, 1], [0.3, 0], [1.6, 0], [2.0, 1]], 'linear'),
      track(o.glint_r.id, 'opacity', [[0, 1], [0.32, 0], [1.6, 0], [2.0, 1]], 'linear'),
    ],
  });
}

/** 撒欢：高频弹跳 + 眼睛忽大忽小 */
export function createFrolicScene(): Scene {
  return buildScene({
    name: '撒欢',
    stateName: '撒欢',
    duration: 1.2,
    objects: [
      ...eyeStack(56, 50, 34, 18, 7),
      { name: 'star', type: 'star', x: 118, y: 8, w: 20, h: 18, asPath: true, props: { opacity: 0 } },
    ],
    tracks: (o) => [
      morph(o.eye_l.id, [[0, eyeHappy()], [0.3, eyeWobble()], [0.6, eyeHappy()], [0.9, eyeWobble()], [1.2, eyeHappy()]]),
      morph(o.eye_r.id, [[0, eyeWobble()], [0.3, eyeHappy()], [0.6, eyeWobble()], [0.9, eyeHappy()], [1.2, eyeWobble()]]),
      track(o.eye_l.id, 'translation.y', oscillate(1.2, 3, 4, -12), SNAP),
      track(o.eye_r.id, 'translation.y', oscillate(1.2, 3, -12, 4), SNAP),
      track(o.eye_l.id, 'scale.y', oscillate(1.2, 3, 0.82, 1.2)),
      track(o.eye_r.id, 'scale.y', oscillate(1.2, 3, 1.2, 0.82)),
      track(o.pupil_l.id, 'opacity', [[0, 0], [1.2, 0]], 'linear'),
      track(o.pupil_r.id, 'opacity', [[0, 0], [1.2, 0]], 'linear'),
      track(o.glint_l.id, 'opacity', [[0, 0], [1.2, 0]], 'linear'),
      track(o.glint_r.id, 'opacity', [[0, 0], [1.2, 0]], 'linear'),
      track(o.star.id, 'opacity', [[0, 0], [0.2, 1], [0.5, 0], [0.7, 1], [1.0, 0], [1.2, 0]], 'linear'),
      track(o.star.id, 'rotation.angle', [[0, 0, 'linear'], [1.2, 200, 'linear']]),
    ],
  });
}

/** 卖萌：眯眼 + 腮红脉动 + 反复小幅歪头 */
export function createActCuteScene(): Scene {
  return buildScene({
    name: '卖萌',
    stateName: '卖萌',
    duration: 2.2,
    objects: [
      ...eyeStack(58, 46, 38, 18, 7),
      { name: 'blush_l', type: 'ellipse', x: 16, y: 84, w: 38, h: 16, props: { opacity: 0.9 } },
      { name: 'blush_r', type: 'ellipse', x: 202, y: 84, w: 38, h: 16, props: { opacity: 0.9 } },
      { name: 'mouth', type: 'ellipse', x: 120, y: 96, w: 16, h: 12 },
    ],
    tracks: (o) => [
      morph(o.eye_l.id, [[0, eyeSquint()], [1.1, eyeHappy()], [2.2, eyeSquint()]]),
      morph(o.eye_r.id, [[0, eyeSquint()], [1.15, eyeHappy()], [2.2, eyeSquint()]]),
      track(o.pupil_l.id, 'opacity', [[0, 0], [2.2, 0]], 'linear'),
      track(o.pupil_r.id, 'opacity', [[0, 0], [2.2, 0]], 'linear'),
      track(o.glint_l.id, 'opacity', [[0, 0], [2.2, 0]], 'linear'),
      track(o.glint_r.id, 'opacity', [[0, 0], [2.2, 0]], 'linear'),
      track(o.eye_l.id, 'rotation.angle', oscillate(2.2, 2, -7, 7)),
      track(o.eye_r.id, 'rotation.angle', oscillate(2.2, 2, -7, 7)),
      track(o.blush_l.id, 'scale.x', oscillate(2.2, 3, 0.88, 1.18)),
      track(o.blush_r.id, 'scale.x', oscillate(2.2, 3, 1.18, 0.88)),
      track(o.mouth.id, 'scale.y', oscillate(2.2, 3, 0.8, 1.4)),
    ],
  });
}

/** 抽气：一瞬间放大再缓缓回落 */
export function createGaspScene(): Scene {
  return buildScene({
    name: '抽气',
    stateName: '抽气',
    duration: 1.8,
    objects: [
      ...eyeStack(58, 54, 34, 24, 10),
      { name: 'mouth', type: 'ellipse', x: 118, y: 94, w: 20, h: 16 },
    ],
    tracks: (o) => [
      // single sharp intake: 3 frames up, then a long slow recovery
      morph(o.eye_l.id, [[0, eyeRound()], [0.12, eyeWide(), SNAP], [1.1, eyeWide()], [1.8, eyeRound()]]),
      morph(o.eye_r.id, [[0, eyeRound()], [0.12, eyeWide(), SNAP], [1.1, eyeWide()], [1.8, eyeRound()]]),
      track(o.eye_l.id, 'scale.x', [[0, 1], [0.12, 1.35, SNAP], [0.4, 1.18], [1.1, 1.14], [1.8, 1]]),
      track(o.eye_l.id, 'scale.y', [[0, 1], [0.12, 1.35, SNAP], [0.4, 1.18], [1.1, 1.14], [1.8, 1]]),
      track(o.eye_r.id, 'scale.x', [[0, 1], [0.12, 1.35, SNAP], [0.4, 1.18], [1.1, 1.14], [1.8, 1]]),
      track(o.eye_r.id, 'scale.y', [[0, 1], [0.12, 1.35, SNAP], [0.4, 1.18], [1.1, 1.14], [1.8, 1]]),
      track(o.pupil_l.id, 'scale.x', [[0, 1], [0.12, 0.68, SNAP], [1.1, 0.72], [1.8, 1]]),
      track(o.pupil_r.id, 'scale.x', [[0, 1], [0.12, 0.68, SNAP], [1.1, 0.72], [1.8, 1]]),
      track(o.mouth.id, 'scale.y', [[0, 0.5], [0.12, 1.6, SNAP], [0.5, 1.2], [1.8, 0.5]]),
    ],
  });
}

/* ============================================================
   低落 / 慵懒
   ============================================================ */

/** 委屈巴巴：垂眼 + 瞳孔上瞟 + 细微颤抖 */
export function createWhimperScene(): Scene {
  return buildScene({
    name: '委屈巴巴',
    stateName: '委屈',
    duration: 2.8,
    objects: [
      ...eyeStack(60, 56, 32, 26, 10),
      { name: 'mouth', type: 'arc', x: 112, y: 98, w: 34, h: 14, asPath: true },
    ],
    tracks: (o) => [
      morph(o.eye_l.id, [[0, eyeRound()], [0.5, eyeSad()], [2.3, eyeSad()], [2.8, eyeRound()]]),
      morph(o.eye_r.id, [[0, eyeRound()], [0.52, eyeSad()], [2.3, eyeSad()], [2.8, eyeRound()]]),
      // looking up at you is the "please" signal
      track(o.pupil_l.id, 'translation.y', [[0, 0], [0.6, -7], [2.3, -7], [2.8, 0]]),
      track(o.pupil_r.id, 'translation.y', [[0, 0], [0.6, -7], [2.3, -7], [2.8, 0]]),
      track(o.glint_l.id, 'translation.y', [[0, 0], [0.6, -7], [2.3, -7], [2.8, 0]]),
      track(o.glint_r.id, 'translation.y', [[0, 0], [0.6, -7], [2.3, -7], [2.8, 0]]),
      // small fast tremble = holding back
      track(o.pupil_l.id, 'translation.x', oscillate(2.8, 9, -1.5, 1.5), 'linear'),
      track(o.pupil_r.id, 'translation.x', oscillate(2.8, 9, 1.5, -1.5), 'linear'),
      track(o.mouth.id, 'scale.x', [[0, 1], [0.5, 0.68], [2.3, 0.68], [2.8, 1]]),
      track(o.mouth.id, 'translation.y', [[0, 0], [0.5, 4], [2.3, 4], [2.8, 0]]),
    ],
  });
}

/** 打瞌睡：眼睛三段下沉，头一点一点往下掉 */
export function createDozeScene(): Scene {
  return buildScene({
    name: '打瞌睡',
    stateName: '瞌睡',
    duration: 4.0,
    objects: [
      ...eyeStack(58, 52, 34, 20, 8),
      { name: 'zzz', type: 'wave', x: 206, y: 16, w: 34, h: 15, asPath: true, props: { opacity: 0 } },
    ],
    tracks: (o) => [
      morph(o.eye_l.id, [[0, eyeSquint()], [1.4, eyeClosed()], [1.9, eyeSquint()], [3.0, eyeClosed()], [3.6, eyeSquint()], [4.0, eyeSquint()]]),
      morph(o.eye_r.id, [[0, eyeSquint()], [1.45, eyeClosed()], [1.95, eyeSquint()], [3.05, eyeClosed()], [3.62, eyeSquint()], [4.0, eyeSquint()]]),
      // head nods down and jerks back up — the classic fighting-sleep beat
      track(o.eye_l.id, 'translation.y', [[0, 0], [1.4, 11], [1.6, 11], [1.9, -3, BOUNCE], [2.2, 0], [3.0, 11], [3.3, 11], [3.6, -3, BOUNCE], [4.0, 0]]),
      track(o.eye_r.id, 'translation.y', [[0, 0], [1.45, 11], [1.6, 11], [1.95, -3, BOUNCE], [2.2, 0], [3.05, 11], [3.3, 11], [3.62, -3, BOUNCE], [4.0, 0]]),
      track(o.pupil_l.id, 'opacity', [[0, 0.7], [1.3, 0], [1.95, 0.7], [2.9, 0], [3.65, 0.7], [4.0, 0.7]], 'linear'),
      track(o.pupil_r.id, 'opacity', [[0, 0.7], [1.35, 0], [2.0, 0.7], [2.95, 0], [3.67, 0.7], [4.0, 0.7]], 'linear'),
      track(o.glint_l.id, 'opacity', [[0, 0], [4.0, 0]], 'linear'),
      track(o.glint_r.id, 'opacity', [[0, 0], [4.0, 0]], 'linear'),
      track(o.zzz.id, 'opacity', [[0.6, 0], [1.6, 0.9], [3.2, 0]]),
      track(o.zzz.id, 'translation.y', [[0.6, 0], [3.2, -24]], 'easeOut'),
      track(o.zzz.id, 'scale.x', [[0.6, 0.6], [3.2, 1.15]], 'easeOut'),
    ],
  });
}

/** 饿了：垂眼 + 嘴反复开合 + 音符般的小圈 */
export function createHungryScene(): Scene {
  return buildScene({
    name: '饿了',
    stateName: '饿了',
    duration: 2.4,
    objects: [
      ...eyeStack(56, 48, 36, 20, 8),
      { name: 'mouth', type: 'ellipse', x: 114, y: 92, w: 28, h: 20 },
      { name: 'drop', type: 'teardrop', x: 140, y: 100, w: 12, h: 16, asPath: true, props: { opacity: 0 } },
    ],
    tracks: (o) => [
      morph(o.eye_l.id, [[0, eyeSad()], [1.2, eyeSquint()], [2.4, eyeSad()]]),
      morph(o.eye_r.id, [[0, eyeSad()], [1.25, eyeSquint()], [2.4, eyeSad()]]),
      track(o.pupil_l.id, 'translation.y', [[0, 0], [1.2, 4], [2.4, 0]]),
      track(o.pupil_r.id, 'translation.y', [[0, 0], [1.2, 4], [2.4, 0]]),
      // mouth opens in a slow rhythm, like a sigh
      track(o.mouth.id, 'scale.y', [[0, 0.5], [0.6, 1.5], [1.2, 0.6], [1.8, 1.4], [2.4, 0.5]]),
      track(o.mouth.id, 'scale.x', [[0, 1], [0.6, 0.86], [1.2, 1.04], [2.4, 1]]),
      track(o.drop.id, 'opacity', [[0.8, 0], [1.2, 0.9], [2.0, 0.9], [2.3, 0]]),
      track(o.drop.id, 'translation.y', [[1.2, 0], [2.3, 14]], 'easeIn'),
    ],
  });
}

/** 专注：眯眼 + 瞳孔缩小定住，只有极慢呼吸 */
export function createFocusScene(): Scene {
  return buildScene({
    name: '专注',
    stateName: '专注',
    duration: 3.0,
    objects: [
      ...eyeStack(58, 46, 38, 14, 6),
      { name: 'brow_l', type: 'trapezoid', x: 48, y: 22, w: 56, h: 11, asPath: true },
      { name: 'brow_r', type: 'trapezoid', x: 152, y: 22, w: 56, h: 11, asPath: true },
    ],
    tracks: (o) => [
      morph(o.eye_l.id, [[0, eyeRound()], [0.5, eyeSquint()], [2.5, eyeSquint()], [3.0, eyeRound()]]),
      morph(o.eye_r.id, [[0, eyeRound()], [0.5, eyeSquint()], [2.5, eyeSquint()], [3.0, eyeRound()]]),
      track(o.pupil_l.id, 'scale.x', [[0, 1], [0.5, 0.7], [2.5, 0.7], [3.0, 1]]),
      track(o.pupil_l.id, 'scale.y', [[0, 1], [0.5, 0.7], [2.5, 0.7], [3.0, 1]]),
      track(o.pupil_r.id, 'scale.x', [[0, 1], [0.5, 0.7], [2.5, 0.7], [3.0, 1]]),
      track(o.pupil_r.id, 'scale.y', [[0, 1], [0.5, 0.7], [2.5, 0.7], [3.0, 1]]),
      // brows press in slightly and hold — concentration, not anger
      track(o.brow_l.id, 'translation.y', [[0, 0], [0.5, 5], [2.5, 5], [3.0, 0]]),
      track(o.brow_r.id, 'translation.y', [[0, 0], [0.5, 5], [2.5, 5], [3.0, 0]]),
      track(o.brow_l.id, 'rotation.angle', [[0, 0], [0.5, 8], [2.5, 8], [3.0, 0]]),
      track(o.brow_r.id, 'rotation.angle', [[0, 0], [0.5, -8], [2.5, -8], [3.0, 0]]),
      track(o.eye_l.id, 'scale.y', [[0, 1], [1.5, 0.94], [3.0, 1]]),
      track(o.eye_r.id, 'scale.y', [[0, 1], [1.5, 0.94], [3.0, 1]]),
    ],
  });
}

/* ============================================================
   小情绪
   ============================================================ */

/** 傲娇：上翻眼 + 转头不看你 */
export function createTsundereScene(): Scene {
  return buildScene({
    name: '傲娇',
    stateName: '傲娇',
    duration: 2.6,
    objects: [
      ...eyeStack(58, 48, 36, 20, 8),
      { name: 'blush_l', type: 'ellipse', x: 20, y: 86, w: 34, h: 14, props: { opacity: 0 } },
      { name: 'blush_r', type: 'ellipse', x: 202, y: 86, w: 34, h: 14, props: { opacity: 0 } },
    ],
    tracks: (o) => [
      morph(o.eye_l.id, [[0, eyeRound()], [0.5, eyeUp(), SNAP], [2.1, eyeUp()], [2.6, eyeRound()]]),
      morph(o.eye_r.id, [[0, eyeRound()], [0.5, eyeUp(), SNAP], [2.1, eyeUp()], [2.6, eyeRound()]]),
      // whole face turns away, then peeks back
      track(o.eye_l.id, 'translation.x', [[0, 0], [0.5, -13, SNAP], [1.7, -13], [2.1, -6], [2.6, 0]]),
      track(o.eye_r.id, 'translation.x', [[0, 0], [0.5, -13, SNAP], [1.7, -13], [2.1, -6], [2.6, 0]]),
      track(o.pupil_l.id, 'translation.x', [[0, 0], [0.5, -17], [1.7, -17], [2.1, -4], [2.6, 0]]),
      track(o.pupil_r.id, 'translation.x', [[0, 0], [0.5, -17], [1.7, -17], [2.1, -4], [2.6, 0]]),
      track(o.pupil_l.id, 'translation.y', [[0, 0], [0.5, -8], [2.1, -8], [2.6, 0]]),
      track(o.pupil_r.id, 'translation.y', [[0, 0], [0.5, -8], [2.1, -8], [2.6, 0]]),
      track(o.glint_l.id, 'opacity', [[0, 1], [0.5, 0], [2.1, 0], [2.6, 1]], 'linear'),
      track(o.glint_r.id, 'opacity', [[0, 1], [0.5, 0], [2.1, 0], [2.6, 1]], 'linear'),
      // the blush betrays it
      track(o.blush_l.id, 'opacity', [[0.8, 0], [1.4, 0.8], [2.1, 0.8], [2.5, 0]]),
      track(o.blush_r.id, 'opacity', [[0.8, 0], [1.4, 0.8], [2.1, 0.8], [2.5, 0]]),
    ],
  });
}

/** 得瑟：眯眼上扬 + 眉毛反复挑动 */
export function createSmirkScene(): Scene {
  return buildScene({
    name: '得瑟',
    stateName: '得瑟',
    duration: 2.2,
    objects: [
      ...eyeStack(58, 44, 40, 18, 7),
      { name: 'brow_l', type: 'trapezoid', x: 48, y: 24, w: 54, h: 11, asPath: true },
      { name: 'brow_r', type: 'trapezoid', x: 154, y: 24, w: 54, h: 11, asPath: true },
      { name: 'mouth', type: 'arc', x: 106, y: 92, w: 46, h: 18, asPath: true, props: { flipV: true } },
    ],
    tracks: (o) => [
      morph(o.eye_l.id, [[0, eyeRound()], [0.4, eyeSquint()], [1.8, eyeSquint()], [2.2, eyeRound()]]),
      morph(o.eye_r.id, [[0, eyeRound()], [0.42, eyeSquint()], [1.8, eyeSquint()], [2.2, eyeRound()]]),
      // brows waggle twice: the "heh heh" beat
      track(o.brow_l.id, 'translation.y', [[0, 0], [0.4, -9, SNAP], [0.7, -3], [1.0, -9], [1.3, -3], [1.8, -9], [2.2, 0]]),
      track(o.brow_r.id, 'translation.y', [[0, 0], [0.42, -9, SNAP], [0.72, -3], [1.02, -9], [1.32, -3], [1.8, -9], [2.2, 0]]),
      track(o.brow_l.id, 'rotation.angle', [[0, 0], [0.4, -13], [1.8, -13], [2.2, 0]]),
      track(o.brow_r.id, 'rotation.angle', [[0, 0], [0.42, 13], [1.8, 13], [2.2, 0]]),
      track(o.mouth.id, 'rotation.angle', [[0, 0], [0.4, 11], [1.8, 11], [2.2, 0]]),
      track(o.mouth.id, 'scale.x', [[0, 0.8], [0.4, 1.15, BOUNCE], [1.8, 1.15], [2.2, 0.8]]),
      track(o.glint_l.id, 'opacity', [[0, 1], [0.4, 0], [1.9, 0], [2.2, 1]], 'linear'),
      track(o.glint_r.id, 'opacity', [[0, 1], [0.42, 0], [1.9, 0], [2.2, 1]], 'linear'),
    ],
  });
}

/** 躲避：瞳孔缩小 + 整体后缩 + 快速抖 */
export function createFlinchScene(): Scene {
  return buildScene({
    name: '躲避',
    stateName: '躲避',
    duration: 1.6,
    objects: eyeStack(62, 58, 30, 14, 6),
    tracks: (o) => [
      morph(o.eye_l.id, [[0, eyeRound()], [0.14, eyeWide(), SNAP], [1.1, eyeWide()], [1.6, eyeRound()]]),
      morph(o.eye_r.id, [[0, eyeRound()], [0.14, eyeWide(), SNAP], [1.1, eyeWide()], [1.6, eyeRound()]]),
      // shrink back and away, then creep forward again
      track(o.eye_l.id, 'scale.x', [[0, 1], [0.14, 0.78, SNAP], [1.1, 0.84], [1.6, 1]]),
      track(o.eye_l.id, 'scale.y', [[0, 1], [0.14, 0.78, SNAP], [1.1, 0.84], [1.6, 1]]),
      track(o.eye_r.id, 'scale.x', [[0, 1], [0.14, 0.78, SNAP], [1.1, 0.84], [1.6, 1]]),
      track(o.eye_r.id, 'scale.y', [[0, 1], [0.14, 0.78, SNAP], [1.1, 0.84], [1.6, 1]]),
      track(o.eye_l.id, 'translation.y', [[0, 0], [0.14, 8, SNAP], [1.1, 6], [1.6, 0]]),
      track(o.eye_r.id, 'translation.y', [[0, 0], [0.14, 8, SNAP], [1.1, 6], [1.6, 0]]),
      // high-frequency jitter is what separates fear from sadness
      track(o.eye_l.id, 'translation.x', oscillate(1.6, 11, -2.5, 2.5), 'linear'),
      track(o.eye_r.id, 'translation.x', oscillate(1.6, 11, 2.5, -2.5), 'linear'),
      track(o.pupil_l.id, 'translation.y', [[0, 0], [0.14, 8], [1.1, 6], [1.6, 0]]),
      track(o.pupil_r.id, 'translation.y', [[0, 0], [0.14, 8], [1.1, 6], [1.6, 0]]),
    ],
  });
}

/** 呆住：完全静止 + 一次极慢的眨眼 */
export function createBlankScene(): Scene {
  return buildScene({
    name: '呆住',
    stateName: '呆住',
    duration: 3.4,
    objects: eyeStack(58, 52, 34, 20, 8),
    tracks: (o) => [
      // the joke is the stillness; one very slow blink breaks it
      morph(o.eye_l.id, [[0, eyeRound()], [2.0, eyeRound()], [2.35, eyeClosed()], [2.7, eyeRound()], [3.4, eyeRound()]]),
      morph(o.eye_r.id, [[0, eyeRound()], [2.02, eyeRound()], [2.37, eyeClosed()], [2.72, eyeRound()], [3.4, eyeRound()]]),
      track(o.pupil_l.id, 'scale.y', [[2.0, 1], [2.35, 0.12], [2.7, 1], [3.4, 1]]),
      track(o.pupil_r.id, 'scale.y', [[2.02, 1], [2.37, 0.12], [2.72, 1], [3.4, 1]]),
      track(o.glint_l.id, 'opacity', [[0, 0.55], [2.3, 0], [2.75, 0.55], [3.4, 0.55]], 'linear'),
      track(o.glint_r.id, 'opacity', [[0, 0.55], [2.32, 0], [2.77, 0.55], [3.4, 0.55]], 'linear'),
      // an almost imperceptible drift keeps it from looking like a frozen frame
      track(o.eye_l.id, 'translation.y', [[0, 0], [1.7, 1.5], [3.4, 0]]),
      track(o.eye_r.id, 'translation.y', [[0, 0], [1.7, 1.5], [3.4, 0]]),
    ],
  });
}

/** 得到安慰：垂眼慢慢弯成笑眼 */
export function createComfortedScene(): Scene {
  return buildScene({
    name: '被安慰',
    stateName: '被安慰',
    duration: 3.0,
    objects: [
      ...eyeStack(58, 52, 34, 22, 9),
      { name: 'tear', type: 'teardrop', x: 62, y: 82, w: 13, h: 17, asPath: true, props: { opacity: 0 } },
      { name: 'blush_l', type: 'ellipse', x: 20, y: 86, w: 34, h: 14, props: { opacity: 0 } },
      { name: 'blush_r', type: 'ellipse', x: 202, y: 86, w: 34, h: 14, props: { opacity: 0 } },
    ],
    tracks: (o) => [
      // sad -> squint -> happy: the whole arc is the point
      morph(o.eye_l.id, [[0, eyeSad()], [1.2, eyeSquint()], [2.0, eyeHappy(), BOUNCE], [3.0, eyeHappy()]]),
      morph(o.eye_r.id, [[0, eyeSad()], [1.25, eyeSquint()], [2.05, eyeHappy(), BOUNCE], [3.0, eyeHappy()]]),
      track(o.pupil_l.id, 'opacity', [[0, 1], [1.9, 0], [3.0, 0]], 'linear'),
      track(o.pupil_r.id, 'opacity', [[0, 1], [1.95, 0], [3.0, 0]], 'linear'),
      track(o.glint_l.id, 'opacity', [[0, 0.4], [1.9, 0], [3.0, 0]], 'linear'),
      track(o.glint_r.id, 'opacity', [[0, 0.4], [1.95, 0], [3.0, 0]], 'linear'),
      // one last tear falls as it cheers up
      track(o.tear.id, 'opacity', [[0.3, 0], [0.7, 1], [1.5, 1], [1.8, 0]]),
      track(o.tear.id, 'translation.y', [[0.7, 0], [1.8, 22]], 'easeIn'),
      track(o.blush_l.id, 'opacity', [[1.6, 0], [2.2, 0.85], [3.0, 0.85]]),
      track(o.blush_r.id, 'opacity', [[1.6, 0], [2.2, 0.85], [3.0, 0.85]]),
      track(o.eye_l.id, 'translation.y', [[0, 4], [2.0, -2, BOUNCE], [3.0, 0]]),
      track(o.eye_r.id, 'translation.y', [[0, 4], [2.05, -2, BOUNCE], [3.0, 0]]),
    ],
  });
}

/** 哼哼：单眼眯 + 鼻息般的两次短促抽动 */
export function createHmphScene(): Scene {
  return buildScene({
    name: '哼哼',
    stateName: '哼哼',
    duration: 1.8,
    objects: [
      ...eyeStack(58, 48, 36, 18, 7),
      { name: 'puff_l', type: 'wave', x: 26, y: 74, w: 30, h: 14, asPath: true, props: { opacity: 0 } },
      { name: 'puff_r', type: 'wave', x: 200, y: 74, w: 30, h: 14, asPath: true, props: { opacity: 0 } },
    ],
    tracks: (o) => [
      // asymmetric squint: one eye nearly shut, the other only narrowed
      morph(o.eye_l.id, [[0, eyeRound()], [0.3, eyeSquint()], [1.4, eyeSquint()], [1.8, eyeRound()]]),
      morph(o.eye_r.id, [[0, eyeRound()], [0.3, eyeUp()], [1.4, eyeUp()], [1.8, eyeRound()]]),
      // two sharp snorts
      track(o.eye_l.id, 'scale.x', [[0, 1], [0.35, 1.1, SNAP], [0.5, 1], [0.85, 1.1, SNAP], [1.0, 1], [1.8, 1]]),
      track(o.eye_r.id, 'scale.x', [[0, 1], [0.35, 1.1, SNAP], [0.5, 1], [0.85, 1.1, SNAP], [1.0, 1], [1.8, 1]]),
      track(o.puff_l.id, 'opacity', [[0.3, 0], [0.4, 0.9], [0.7, 0], [0.8, 0.9], [1.15, 0], [1.8, 0]], 'linear'),
      track(o.puff_r.id, 'opacity', [[0.3, 0], [0.4, 0.9], [0.7, 0], [0.8, 0.9], [1.15, 0], [1.8, 0]], 'linear'),
      track(o.puff_l.id, 'translation.x', [[0.35, 0], [0.7, -14], [0.8, 0], [1.15, -14], [1.8, -14]], 'easeOut'),
      track(o.puff_r.id, 'translation.x', [[0.35, 0], [0.7, 14], [0.8, 0], [1.15, 14], [1.8, 14]], 'easeOut'),
      track(o.glint_l.id, 'opacity', [[0, 1], [0.3, 0], [1.5, 0], [1.8, 1]], 'linear'),
      track(o.glint_r.id, 'opacity', [[0, 1], [0.3, 0], [1.5, 0], [1.8, 1]], 'linear'),
    ],
  });
}

/** 摇头晃脑：跟着节拍左右摆，眼睛半闭享受 */
export function createGrooveScene(): Scene {
  return buildScene({
    name: '摇头晃脑',
    stateName: '摇摆',
    duration: 1.6,
    objects: [
      ...eyeStack(56, 44, 38, 18, 7),
      { name: 'note_l', type: 'diamond', x: 22, y: 24, w: 16, h: 15, asPath: true, props: { opacity: 0 } },
      { name: 'note_r', type: 'diamond', x: 218, y: 24, w: 16, h: 15, asPath: true, props: { opacity: 0 } },
    ],
    tracks: (o) => [
      morph(o.eye_l.id, [[0, eyeSquint()], [0.4, eyeHappy()], [0.8, eyeSquint()], [1.2, eyeHappy()], [1.6, eyeSquint()]]),
      morph(o.eye_r.id, [[0, eyeHappy()], [0.4, eyeSquint()], [0.8, eyeHappy()], [1.2, eyeSquint()], [1.6, eyeHappy()]]),
      track(o.eye_l.id, 'rotation.angle', oscillate(1.6, 2, -10, 10)),
      track(o.eye_r.id, 'rotation.angle', oscillate(1.6, 2, -10, 10)),
      track(o.eye_l.id, 'translation.x', oscillate(1.6, 2, -7, 7)),
      track(o.eye_r.id, 'translation.x', oscillate(1.6, 2, -7, 7)),
      track(o.eye_l.id, 'translation.y', oscillate(1.6, 4, 0, -4)),
      track(o.eye_r.id, 'translation.y', oscillate(1.6, 4, -4, 0)),
      track(o.pupil_l.id, 'opacity', [[0, 0], [1.6, 0]], 'linear'),
      track(o.pupil_r.id, 'opacity', [[0, 0], [1.6, 0]], 'linear'),
      track(o.glint_l.id, 'opacity', [[0, 0], [1.6, 0]], 'linear'),
      track(o.glint_r.id, 'opacity', [[0, 0], [1.6, 0]], 'linear'),
      track(o.note_l.id, 'opacity', [[0, 0], [0.3, 1], [0.9, 0], [1.6, 0]]),
      track(o.note_r.id, 'opacity', [[0.4, 0], [0.7, 1], [1.3, 0], [1.6, 0]]),
      track(o.note_l.id, 'translation.y', [[0.3, 0], [0.9, -18]], 'easeOut'),
      track(o.note_r.id, 'translation.y', [[0.7, 0], [1.3, -18]], 'easeOut'),
    ],
  });
}

/** 眨巴眨巴：连续三次快速眨眼，可爱的招牌动作 */
export function createBlinkTwiceScene(): Scene {
  return buildScene({
    name: '眨巴眨巴',
    stateName: '眨巴',
    duration: 2.4,
    objects: eyeStack(60, 56, 32, 24, 10),
    tracks: (o) => {
      const open = eyeRound();
      const shut = eyeClosed();
      const at = [0.4, 0.72, 1.04];
      const keys: [number, typeof open][] = [[0, open]];
      for (const t of at) {
        keys.push([t, open], [t + 0.08, shut], [t + 0.17, open]);
      }
      keys.push([2.4, open]);
      const keysR = keys.map(([t, s]) => [Math.min(2.4, t === 0 || t === 2.4 ? t : t + 0.02), s] as [number, typeof open]);
      return [
        morph(o.eye_l.id, keys),
        morph(o.eye_r.id, keysR),
        track(o.pupil_l.id, 'scale.y', [
          [0, 1], [0.4, 1], [0.48, 0.12], [0.57, 1, BOUNCE],
          [0.72, 1], [0.8, 0.12], [0.89, 1, BOUNCE],
          [1.04, 1], [1.12, 0.12], [1.21, 1, BOUNCE], [2.4, 1],
        ]),
        track(o.pupil_r.id, 'scale.y', [
          [0, 1], [0.42, 1], [0.5, 0.12], [0.59, 1, BOUNCE],
          [0.74, 1], [0.82, 0.12], [0.91, 1, BOUNCE],
          [1.06, 1], [1.14, 0.12], [1.23, 1, BOUNCE], [2.4, 1],
        ]),
        // eyes widen a touch after the last blink, as if waiting for a reply
        track(o.eye_l.id, 'scale.x', [[0, 1], [1.3, 1.06, BOUNCE], [2.0, 1.04], [2.4, 1]]),
        track(o.eye_r.id, 'scale.x', [[0, 1], [1.3, 1.06, BOUNCE], [2.0, 1.04], [2.4, 1]]),
      ];
    },
  });
}
