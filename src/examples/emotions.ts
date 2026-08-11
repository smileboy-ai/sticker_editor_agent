import { Scene } from '../model/schema';
import { BOUNCE, SNAP, buildScene, eyes, track } from './builder';

/* ============================================================
   基础情绪
   ============================================================ */

/** 眼睛压扁下垂 + 泪滴滑落 */
export function createSadScene(): Scene {
  return buildScene({
    name: '难过',
    stateName: '难过',
    duration: 2.2,
    objects: [
      ...eyes(55, 49, 38),
      { name: 'lid_l', type: 'semicircle', x: 55, y: 28, w: 55, h: 25, asPath: true },
      { name: 'lid_r', type: 'semicircle', x: 145, y: 28, w: 55, h: 25, asPath: true },
      { name: 'tear', type: 'teardrop', x: 64, y: 80, w: 15, h: 19, asPath: true, props: { opacity: 0 } },
    ],
    tracks: (o) => [
      // eyes squash slightly and sink
      track(o.eye_l.id, 'scale.y', [[0, 1], [1.1, 0.78], [2.2, 1]]),
      track(o.eye_r.id, 'scale.y', [[0, 1], [1.1, 0.78], [2.2, 1]]),
      track(o.eye_l.id, 'translation.y', [[0, 0], [1.1, 6], [2.2, 0]]),
      track(o.eye_r.id, 'translation.y', [[0, 0], [1.1, 6], [2.2, 0]]),
      // upper lids droop inward
      track(o.lid_l.id, 'rotation.angle', [[0, -6], [1.1, -16], [2.2, -6]]),
      track(o.lid_r.id, 'rotation.angle', [[0, 6], [1.1, 16], [2.2, 6]]),
      // one tear swells, slides down, fades
      track(o.tear.id, 'opacity', [[0.5, 0], [0.9, 1], [1.7, 1], [1.95, 0]]),
      track(o.tear.id, 'translation.y', [[0.9, 0], [1.95, 34]], 'easeIn'),
      track(o.tear.id, 'scale.x', [[0.5, 0.5], [0.9, 1]], 'easeOut'),
      track(o.tear.id, 'scale.y', [[0.5, 0.5], [0.9, 1]], 'easeOut'),
    ],
  });
}

/** 眼睛骤然放大 + 星爆闪现 */
export function createSurprisedScene(): Scene {
  return buildScene({
    name: '惊讶',
    stateName: '惊讶',
    duration: 1.6,
    objects: [
      ...eyes(49, 44, 42),
      { name: 'spark_l', type: 'burst', x: 47, y: 19, w: 23, h: 21, asPath: true, props: { opacity: 0 } },
      { name: 'spark_r', type: 'burst', x: 186, y: 19, w: 23, h: 21, asPath: true, props: { opacity: 0 } },
    ],
    tracks: (o) => [
      track(o.eye_l.id, 'scale.x', [[0, 1], [0.18, 1.42, SNAP], [0.9, 1.32], [1.6, 1]]),
      track(o.eye_l.id, 'scale.y', [[0, 1], [0.18, 1.42, SNAP], [0.9, 1.32], [1.6, 1]]),
      track(o.eye_r.id, 'scale.x', [[0, 1], [0.18, 1.42, SNAP], [0.9, 1.32], [1.6, 1]]),
      track(o.eye_r.id, 'scale.y', [[0, 1], [0.18, 1.42, SNAP], [0.9, 1.32], [1.6, 1]]),
      track(o.spark_l.id, 'opacity', [[0.1, 0], [0.24, 1], [0.6, 0]]),
      track(o.spark_r.id, 'opacity', [[0.14, 0], [0.28, 1], [0.66, 0]]),
      track(o.spark_l.id, 'rotation.angle', [[0.1, -20], [0.6, 25]], 'easeOut'),
      track(o.spark_r.id, 'rotation.angle', [[0.14, 20], [0.66, -25]], 'easeOut'),
    ],
  });
}

/** 半闭眼 + 缓慢长眨 + Z 字飘起 */
export function createSleepyScene(): Scene {
  return buildScene({
    name: '困',
    stateName: '困',
    duration: 3.2,
    objects: [
      ...eyes(58, 51, 38),
      { name: 'lid_l', type: 'semicircle', x: 53, y: 25, w: 60, h: 32, asPath: true },
      { name: 'lid_r', type: 'semicircle', x: 143, y: 25, w: 60, h: 32, asPath: true },
      { name: 'zzz', type: 'wave', x: 198, y: 21, w: 36, h: 15, asPath: true, props: { opacity: 0 } },
    ],
    tracks: (o) => [
      // lids ride low, then close fully twice per loop
      track(o.lid_l.id, 'scale.y', [[0, 1.5], [1.2, 2.5], [1.6, 1.5], [2.6, 2.5], [3.0, 1.5]]),
      track(o.lid_r.id, 'scale.y', [[0, 1.5], [1.2, 2.5], [1.6, 1.5], [2.6, 2.5], [3.0, 1.5]]),
      track(o.eye_l.id, 'scale.y', [[0, 0.8], [1.2, 0.3], [1.6, 0.8], [2.6, 0.3], [3.0, 0.8]]),
      track(o.eye_r.id, 'scale.y', [[0, 0.8], [1.2, 0.3], [1.6, 0.8], [2.6, 0.3], [3.0, 0.8]]),
      // z floats up and fades
      track(o.zzz.id, 'opacity', [[0.4, 0], [1.0, 0.9], [2.4, 0]]),
      track(o.zzz.id, 'translation.y', [[0.4, 0], [2.4, -22]], 'easeOut'),
      track(o.zzz.id, 'scale.x', [[0.4, 0.6], [2.4, 1.1]], 'easeOut'),
    ],
  });
}

/** 单眉上提 + 问号弹出 */
export function createQuestionScene(): Scene {
  return buildScene({
    name: '疑问',
    stateName: '疑问',
    duration: 2.0,
    objects: [
      ...eyes(53, 47, 40),
      { name: 'brow_l', type: 'arc', x: 55, y: 21, w: 55, h: 19, asPath: true },
      { name: 'brow_r', type: 'arc', x: 145, y: 21, w: 55, h: 19, asPath: true },
      { name: 'mark', type: 'crescent', x: 209, y: 23, w: 21, h: 28, asPath: true, props: { opacity: 0 } },
    ],
    tracks: (o) => [
      // only the right brow lifts — the asymmetry is what reads as "huh?"
      track(o.brow_r.id, 'translation.y', [[0, 0], [0.5, -12, BOUNCE], [1.5, -12], [2.0, 0]]),
      track(o.brow_r.id, 'rotation.angle', [[0, 0], [0.5, -12], [1.5, -12], [2.0, 0]]),
      track(o.brow_l.id, 'translation.y', [[0, 0], [0.5, 2], [2.0, 0]]),
      track(o.eye_r.id, 'scale.y', [[0, 1], [0.5, 1.12], [1.5, 1.12], [2.0, 1]]),
      track(o.mark.id, 'opacity', [[0.4, 0], [0.7, 1], [1.7, 1], [1.95, 0]]),
      track(o.mark.id, 'rotation.angle', [[0.7, -8], [1.2, 8], [1.7, -8]]),
      track(o.mark.id, 'scale.x', [[0.4, 0.4], [0.7, 1, BOUNCE]]),
      track(o.mark.id, 'scale.y', [[0.4, 0.4], [0.7, 1, BOUNCE]]),
    ],
  });
}

/* ============================================================
   强表现
   ============================================================ */

/** 双眼变爱心 + 心跳脉冲 */
export function createLoveScene(): Scene {
  return buildScene({
    name: '爱心眼',
    stateName: '爱心眼',
    duration: 1.4,
    objects: [
      { name: 'eye_l', type: 'heart', x: 53, y: 36, w: 60, h: 49, asPath: true },
      { name: 'eye_r', type: 'heart', x: 143, y: 36, w: 60, h: 49, asPath: true },
    ],
    tracks: (o) => [
      // double-beat: strong, weak, rest
      track(o.eye_l.id, 'scale.x', [[0, 1], [0.16, 1.26, SNAP], [0.36, 1], [0.52, 1.12], [0.72, 1], [1.4, 1]]),
      track(o.eye_l.id, 'scale.y', [[0, 1], [0.16, 1.26, SNAP], [0.36, 1], [0.52, 1.12], [0.72, 1], [1.4, 1]]),
      track(o.eye_r.id, 'scale.x', [[0, 1], [0.16, 1.26, SNAP], [0.36, 1], [0.52, 1.12], [0.72, 1], [1.4, 1]]),
      track(o.eye_r.id, 'scale.y', [[0, 1], [0.16, 1.26, SNAP], [0.36, 1], [0.52, 1.12], [0.72, 1], [1.4, 1]]),
      track(o.eye_l.id, 'rotation.angle', [[0, -8], [0.7, -4], [1.4, -8]]),
      track(o.eye_r.id, 'rotation.angle', [[0, 8], [0.7, 4], [1.4, 8]]),
    ],
  });
}

/** 十字眼 + 整体旋转打转 */
export function createDizzyScene(): Scene {
  return buildScene({
    name: '晕',
    stateName: '晕',
    duration: 2.4,
    objects: [
      { name: 'eye_l', type: 'cross', x: 58, y: 40, w: 49, h: 44, asPath: true },
      { name: 'eye_r', type: 'cross', x: 149, y: 40, w: 49, h: 44, asPath: true },
      { name: 'swirl', type: 'wave', x: 102, y: 95, w: 51, h: 17, asPath: true },
    ],
    tracks: (o) => [
      track(o.eye_l.id, 'rotation.angle', [[0, 0], [1.2, 180], [2.4, 360]], 'linear'),
      track(o.eye_r.id, 'rotation.angle', [[0, 0], [1.2, -180], [2.4, -360]], 'linear'),
      // heads bob to sell the loss of balance
      track(o.eye_l.id, 'translation.y', [[0, -4], [0.6, 4], [1.2, -4], [1.8, 4], [2.4, -4]]),
      track(o.eye_r.id, 'translation.y', [[0, 4], [0.6, -4], [1.2, 4], [1.8, -4], [2.4, 4]]),
      track(o.swirl.id, 'translation.x', [[0, -6], [1.2, 6], [2.4, -6]]),
      track(o.swirl.id, 'scale.x', [[0, 0.9], [1.2, 1.1], [2.4, 0.9]]),
    ],
  });
}

/** 眉毛压下 + 闪电炸开 */
export function createAngryScene(): Scene {
  return buildScene({
    name: '生气',
    stateName: '生气',
    duration: 1.8,
    objects: [
      ...eyes(53, 42, 44),
      { name: 'brow_l', type: 'trapezoid', x: 51, y: 27, w: 60, h: 13, asPath: true },
      { name: 'brow_r', type: 'trapezoid', x: 145, y: 27, w: 60, h: 13, asPath: true },
      { name: 'bolt', type: 'bolt', x: 115, y: 8, w: 26, h: 32, asPath: true, props: { opacity: 0 } },
    ],
    tracks: (o) => [
      // brows slam down and inward
      track(o.brow_l.id, 'rotation.angle', [[0, 10], [0.22, 26, SNAP], [1.3, 26], [1.8, 10]]),
      track(o.brow_r.id, 'rotation.angle', [[0, -10], [0.22, -26, SNAP], [1.3, -26], [1.8, -10]]),
      track(o.brow_l.id, 'translation.y', [[0, 0], [0.22, 8], [1.3, 8], [1.8, 0]]),
      track(o.brow_r.id, 'translation.y', [[0, 0], [0.22, 8], [1.3, 8], [1.8, 0]]),
      track(o.eye_l.id, 'scale.y', [[0, 1], [0.22, 0.72], [1.3, 0.72], [1.8, 1]]),
      track(o.eye_r.id, 'scale.y', [[0, 1], [0.22, 0.72], [1.3, 0.72], [1.8, 1]]),
      // two-frame flash reads as a spark on a 1-bit screen
      track(o.bolt.id, 'opacity', [[0.2, 0], [0.28, 1], [0.44, 0], [0.6, 1], [0.76, 0]], 'linear'),
      track(o.bolt.id, 'scale.y', [[0.28, 0.8], [0.76, 1.2]], 'easeOut'),
    ],
  });
}

/** 瞳孔上翻 —— 白眼 / 无语 */
export function createEyeRollScene(): Scene {
  return buildScene({
    name: '白眼',
    stateName: '白眼',
    duration: 2.6,
    objects: [
      ...eyes(58, 51, 38),
      { name: 'pupil_l', type: 'ellipse', x: 73, y: 55, w: 21, h: 19, props: { color: '#000000' } },
      { name: 'pupil_r', type: 'ellipse', x: 162, y: 55, w: 21, h: 19, props: { color: '#000000' } },
    ],
    tracks: (o) => [
      // pupils roll up, hold, drift back
      track(o.pupil_l.id, 'translation.y', [[0, 0], [0.6, -18, SNAP], [1.9, -18], [2.6, 0]]),
      track(o.pupil_r.id, 'translation.y', [[0, 0], [0.6, -18, SNAP], [1.9, -18], [2.6, 0]]),
      track(o.pupil_l.id, 'scale.y', [[0, 1], [0.6, 0.6], [1.9, 0.6], [2.6, 1]]),
      track(o.pupil_r.id, 'scale.y', [[0, 1], [0.6, 0.6], [1.9, 0.6], [2.6, 1]]),
      // a small sigh: eyes squash once at the end
      track(o.eye_l.id, 'scale.y', [[1.9, 1], [2.2, 0.86], [2.6, 1]]),
      track(o.eye_r.id, 'scale.y', [[1.9, 1], [2.2, 0.86], [2.6, 1]]),
    ],
  });
}

/* ============================================================
   状态提示
   ============================================================ */

/** 充电：闪电脉冲 + 电量条上涨 */
export function createChargingScene(): Scene {
  return buildScene({
    name: '充电',
    stateName: '充电',
    duration: 2.0,
    objects: [
      { name: 'shell', type: 'rect', x: 75, y: 44, w: 98, h: 42 },
      // black block masks the empty part, so shrinking it fills the battery
      { name: 'level', type: 'rect', x: 81, y: 49, w: 85, h: 30, props: { color: '#000000' } },
      { name: 'bolt', type: 'bolt', x: 113, y: 38, w: 30, h: 38, asPath: true },
      { name: 'tip', type: 'rect', x: 173, y: 55, w: 9, h: 19 },
    ],
    tracks: (o) => [
      // the mask shrinks in steps, then resets — reads as charging
      track(o.level.id, 'frame.w', [[0, 80], [0.6, 58], [1.2, 34], [1.7, 10], [1.75, 80]], 'linear'),
      track(o.bolt.id, 'opacity', [[0, 1], [0.5, 0.25], [1.0, 1], [1.5, 0.25], [2.0, 1]]),
      track(o.bolt.id, 'scale.x', [[0, 1], [1.0, 1.12], [2.0, 1]]),
      track(o.bolt.id, 'scale.y', [[0, 1], [1.0, 1.12], [2.0, 1]]),
    ],
  });
}

/** 低电量：整体缓慢变暗 + 偶尔闪一下 */
export function createLowBatteryScene(): Scene {
  return buildScene({
    name: '低电量',
    stateName: '低电量',
    duration: 3.0,
    objects: [
      ...eyes(51, 46, 40),
      { name: 'shell', type: 'rect', x: 102, y: 99, w: 51, h: 19 },
      // mask covers most of the cell, leaving only a sliver lit = nearly empty
      { name: 'level', type: 'rect', x: 115, y: 102, w: 34, h: 11, props: { color: '#000000' } },
    ],
    tracks: (o) => [
      // eyes dim and sag, with a weak flicker before recovering
      track(o.eye_l.id, 'opacity', [[0, 1], [1.4, 0.3], [1.5, 0.85], [1.6, 0.3], [2.6, 0.3], [3.0, 1]]),
      track(o.eye_r.id, 'opacity', [[0, 1], [1.4, 0.3], [1.5, 0.85], [1.6, 0.3], [2.6, 0.3], [3.0, 1]]),
      track(o.eye_l.id, 'scale.y', [[0, 1], [1.4, 0.55], [2.6, 0.55], [3.0, 1]]),
      track(o.eye_r.id, 'scale.y', [[0, 1], [1.4, 0.55], [2.6, 0.55], [3.0, 1]]),
      // the last sliver of charge blinks a warning
      track(o.shell.id, 'opacity', [[0, 0.95], [0.7, 0.3], [1.4, 0.95], [2.1, 0.3], [3.0, 0.95]]),
      track(o.level.id, 'frame.w', [[0, 32], [1.5, 36], [3.0, 32]], 'linear'),
    ],
  });
}

/** 听音乐：波浪起伏 + 眼睛随节拍弹 */
export function createMusicScene(): Scene {
  return buildScene({
    name: '听音乐',
    stateName: '听音乐',
    duration: 1.6,
    objects: [
      { name: 'eye_l', type: 'crescent', x: 55, y: 38, w: 53, h: 38, asPath: true },
      { name: 'eye_r', type: 'crescent', x: 147, y: 38, w: 53, h: 38, asPath: true },
      { name: 'wave_a', type: 'wave', x: 75, y: 91, w: 107, h: 21, asPath: true },
      { name: 'note', type: 'diamond', x: 203, y: 28, w: 19, h: 17, asPath: true, props: { opacity: 0 } },
    ],
    tracks: (o) => [
      // four-beat bounce
      track(o.eye_l.id, 'scale.y', [[0, 1], [0.2, 1.2], [0.4, 1], [0.6, 1.2], [0.8, 1], [1.0, 1.2], [1.2, 1], [1.4, 1.2], [1.6, 1]]),
      track(o.eye_r.id, 'scale.y', [[0, 1], [0.2, 1.2], [0.4, 1], [0.6, 1.2], [0.8, 1], [1.0, 1.2], [1.2, 1], [1.4, 1.2], [1.6, 1]]),
      track(o.wave_a.id, 'scale.y', [[0, 0.7], [0.4, 1.35], [0.8, 0.7], [1.2, 1.35], [1.6, 0.7]]),
      track(o.wave_a.id, 'translation.x', [[0, -8], [0.8, 8], [1.6, -8]], 'linear'),
      track(o.note.id, 'opacity', [[0, 0], [0.3, 1], [1.2, 1], [1.5, 0]]),
      track(o.note.id, 'translation.y', [[0.3, 0], [1.5, -26]], 'easeOut'),
      track(o.note.id, 'rotation.angle', [[0.3, -14], [1.5, 14]]),
    ],
  });
}

/** 加载中：三点依次点亮 */
export function createLoadingScene(): Scene {
  return buildScene({
    name: '加载中',
    stateName: '加载中',
    duration: 1.5,
    objects: [
      { name: 'eye_l', type: 'ellipse', x: 62, y: 28, w: 47, h: 42 },
      { name: 'eye_r', type: 'ellipse', x: 147, y: 28, w: 47, h: 42 },
      { name: 'dot_1', type: 'ellipse', x: 94, y: 91, w: 15, h: 13 },
      { name: 'dot_2', type: 'ellipse', x: 121, y: 91, w: 15, h: 13 },
      { name: 'dot_3', type: 'ellipse', x: 147, y: 91, w: 15, h: 13 },
    ],
    tracks: (o) => [
      // staggered pulse — the classic three-dot wait
      track(o.dot_1.id, 'opacity', [[0, 1], [0.25, 0.2], [0.75, 0.2], [1.0, 1], [1.5, 1]]),
      track(o.dot_2.id, 'opacity', [[0, 0.2], [0.25, 1], [0.5, 0.2], [1.25, 0.2], [1.5, 0.2]]),
      track(o.dot_3.id, 'opacity', [[0, 0.2], [0.5, 0.2], [0.75, 1], [1.0, 0.2], [1.5, 0.2]]),
      track(o.dot_1.id, 'scale.x', [[0, 1.2], [0.25, 0.8], [1.0, 1.2], [1.5, 1.2]]),
      track(o.dot_2.id, 'scale.x', [[0, 0.8], [0.25, 1.2], [0.5, 0.8], [1.5, 0.8]]),
      track(o.dot_3.id, 'scale.x', [[0.5, 0.8], [0.75, 1.2], [1.0, 0.8], [1.5, 0.8]]),
      // eyes narrow slightly, like concentrating
      track(o.eye_l.id, 'scale.y', [[0, 0.9], [0.75, 0.75], [1.5, 0.9]]),
      track(o.eye_r.id, 'scale.y', [[0, 0.9], [0.75, 0.75], [1.5, 0.9]]),
    ],
  });
}
