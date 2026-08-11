import { Scene } from '../model/schema';
import { ANTICIPATE, BOUNCE, SNAP, buildScene, eyes, oscillate, pupils, track } from './builder';

/* ============================================================
   情绪
   ============================================================ */

/** 得意：眼睛上扬眯成弧 + 微微仰头 */
export function createSmugScene(): Scene {
  return buildScene({
    name: '得意',
    stateName: '得意',
    duration: 2.0,
    objects: [
      ...eyes(55, 38, 42, 'crescent', true),
      { name: 'brow_l', type: 'arc', x: 53, y: 25, w: 55, h: 17, asPath: true },
      { name: 'brow_r', type: 'arc', x: 147, y: 25, w: 55, h: 17, asPath: true },
      { name: 'mouth', type: 'arc', x: 102, y: 91, w: 51, h: 19, asPath: true, props: { flipV: true } },
    ],
    tracks: (o) => [
      track(o.eye_l.id, 'rotation.angle', [[0, 0], [0.6, -10, BOUNCE], [1.6, -10], [2.0, 0]]),
      track(o.eye_r.id, 'rotation.angle', [[0, 0], [0.6, 10, BOUNCE], [1.6, 10], [2.0, 0]]),
      track(o.brow_l.id, 'translation.y', [[0, 0], [0.6, -7], [1.6, -7], [2.0, 0]]),
      track(o.brow_r.id, 'translation.y', [[0, 0], [0.6, -7], [1.6, -7], [2.0, 0]]),
      // one-sided smirk
      track(o.mouth.id, 'rotation.angle', [[0, 0], [0.6, 9], [1.6, 9], [2.0, 0]]),
      track(o.mouth.id, 'scale.x', [[0, 0.85], [0.6, 1.1], [1.6, 1.1], [2.0, 0.85]]),
    ],
  });
}

/** 委屈：眼睛水汪汪抖动 + 嘴下撇 */
export function createPoutyScene(): Scene {
  return buildScene({
    name: '委屈',
    stateName: '委屈',
    duration: 2.4,
    objects: [
      ...eyes(60, 53, 34),
      ...pupils(26, 60, 53, 34),
      { name: 'mouth', type: 'arc', x: 107, y: 99, w: 43, h: 15, asPath: true },
    ],
    tracks: (o) => [
      // trembling: fast small oscillation reads as holding back tears
      track(o.pupil_l.id, 'translation.x', oscillate(2.4, 8, -1.6, 1.6), 'linear'),
      track(o.pupil_r.id, 'translation.x', oscillate(2.4, 8, 1.6, -1.6), 'linear'),
      track(o.eye_l.id, 'scale.y', [[0, 1], [1.2, 1.12], [2.4, 1]]),
      track(o.eye_r.id, 'scale.y', [[0, 1], [1.2, 1.12], [2.4, 1]]),
      track(o.pupil_l.id, 'translation.y', [[0, 0], [1.2, 4], [2.4, 0]]),
      track(o.pupil_r.id, 'translation.y', [[0, 0], [1.2, 4], [2.4, 0]]),
      track(o.mouth.id, 'scale.x', [[0, 1], [1.2, 0.7], [2.4, 1]]),
      track(o.mouth.id, 'translation.y', [[0, 0], [1.2, 5], [2.4, 0]]),
    ],
  });
}

/** 害羞：目光下移 + 两侧腮红脉动 */
export function createShyScene(): Scene {
  return buildScene({
    name: '害羞',
    stateName: '害羞',
    duration: 2.6,
    objects: [
      ...eyes(53, 42, 38),
      ...pupils(19, 53, 42, 38),
      { name: 'blush_l', type: 'ellipse', x: 32, y: 80, w: 32, h: 13, props: { opacity: 0 } },
      { name: 'blush_r', type: 'ellipse', x: 192, y: 80, w: 32, h: 13, props: { opacity: 0 } },
    ],
    tracks: (o) => [
      // eyes glance down and away
      track(o.pupil_l.id, 'translation.y', [[0, 0], [0.8, 9], [2.0, 9], [2.6, 0]]),
      track(o.pupil_r.id, 'translation.y', [[0, 0], [0.8, 9], [2.0, 9], [2.6, 0]]),
      track(o.pupil_l.id, 'translation.x', [[0, 0], [0.8, -5], [2.0, -5], [2.6, 0]]),
      track(o.pupil_r.id, 'translation.x', [[0, 0], [0.8, -5], [2.0, -5], [2.6, 0]]),
      track(o.eye_l.id, 'scale.y', [[0, 1], [0.8, 0.82], [2.0, 0.82], [2.6, 1]]),
      track(o.eye_r.id, 'scale.y', [[0, 1], [0.8, 0.82], [2.0, 0.82], [2.6, 1]]),
      track(o.blush_l.id, 'opacity', [[0.3, 0], [0.9, 0.85], [1.9, 0.85], [2.5, 0]]),
      track(o.blush_r.id, 'opacity', [[0.3, 0], [0.9, 0.85], [1.9, 0.85], [2.5, 0]]),
      track(o.blush_l.id, 'scale.x', [[0.9, 0.9], [1.4, 1.08], [1.9, 0.9]]),
      track(o.blush_r.id, 'scale.x', [[0.9, 0.9], [1.4, 1.08], [1.9, 0.9]]),
    ],
  });
}

/** 兴奋：快速弹跳 + 星星四射 */
export function createExcitedScene(): Scene {
  return buildScene({
    name: '兴奋',
    stateName: '兴奋',
    duration: 1.2,
    objects: [
      ...eyes(51, 46, 40),
      { name: 'star_l', type: 'star', x: 28, y: 21, w: 21, h: 19, asPath: true },
      { name: 'star_r', type: 'star', x: 207, y: 21, w: 21, h: 19, asPath: true },
    ],
    tracks: (o) => [
      // rapid vertical bounce with squash at the bottom
      track(o.eye_l.id, 'translation.y', [[0, 0], [0.3, -12, SNAP], [0.6, 0], [0.9, -12, SNAP], [1.2, 0]]),
      track(o.eye_r.id, 'translation.y', [[0, 0], [0.3, -12, SNAP], [0.6, 0], [0.9, -12, SNAP], [1.2, 0]]),
      track(o.eye_l.id, 'scale.y', [[0, 0.86], [0.3, 1.12], [0.6, 0.86], [0.9, 1.12], [1.2, 0.86]]),
      track(o.eye_r.id, 'scale.y', [[0, 0.86], [0.3, 1.12], [0.6, 0.86], [0.9, 1.12], [1.2, 0.86]]),
      track(o.star_l.id, 'rotation.angle', [[0, 0], [1.2, 180]], 'linear'),
      track(o.star_r.id, 'rotation.angle', [[0, 0], [1.2, -180]], 'linear'),
      track(o.star_l.id, 'scale.x', oscillate(1.2, 3, 0.7, 1.15)),
      track(o.star_l.id, 'scale.y', oscillate(1.2, 3, 0.7, 1.15)),
      track(o.star_r.id, 'scale.x', oscillate(1.2, 3, 1.15, 0.7)),
      track(o.star_r.id, 'scale.y', oscillate(1.2, 3, 1.15, 0.7)),
    ],
  });
}

/** 无语：眼睛压成横线 + 一滴汗 */
export function createSpeechlessScene(): Scene {
  return buildScene({
    name: '无语',
    stateName: '无语',
    duration: 2.6,
    objects: [
      ...eyes(55, 44, 40),
      { name: 'sweat', type: 'teardrop', x: 203, y: 25, w: 15, h: 19, asPath: true, props: { opacity: 0 } },
    ],
    tracks: (o) => [
      // eyes flatten into dashes and stay there — the deadpan hold is the joke
      track(o.eye_l.id, 'scale.y', [[0, 1], [0.4, 0.14, SNAP], [2.1, 0.14], [2.6, 1]]),
      track(o.eye_r.id, 'scale.y', [[0, 1], [0.4, 0.14, SNAP], [2.1, 0.14], [2.6, 1]]),
      track(o.eye_l.id, 'scale.x', [[0, 1], [0.4, 1.14], [2.1, 1.14], [2.6, 1]]),
      track(o.eye_r.id, 'scale.x', [[0, 1], [0.4, 1.14], [2.1, 1.14], [2.6, 1]]),
      track(o.sweat.id, 'opacity', [[0.6, 0], [0.9, 1], [1.8, 1], [2.05, 0]]),
      track(o.sweat.id, 'translation.y', [[0.9, 0], [2.05, 26]], 'easeIn'),
    ],
  });
}

/** 坏笑：单眼眯起 + 嘴角斜挑 */
export function createMischiefScene(): Scene {
  return buildScene({
    name: '坏笑',
    stateName: '坏笑',
    duration: 2.2,
    objects: [
      ...eyes(53, 46, 38),
      { name: 'brow_r', type: 'trapezoid', x: 145, y: 23, w: 55, h: 11, asPath: true },
      { name: 'mouth', type: 'arc', x: 98, y: 91, w: 60, h: 21, asPath: true, props: { flipV: true } },
    ],
    tracks: (o) => [
      // asymmetric squint is what makes it read as scheming
      track(o.eye_l.id, 'scale.y', [[0, 1], [0.5, 0.34], [1.7, 0.34], [2.2, 1]]),
      track(o.eye_r.id, 'scale.y', [[0, 1], [0.5, 0.8], [1.7, 0.8], [2.2, 1]]),
      track(o.brow_r.id, 'rotation.angle', [[0, 0], [0.5, -18], [1.7, -18], [2.2, 0]]),
      track(o.brow_r.id, 'translation.y', [[0, 0], [0.5, -5], [1.7, -5], [2.2, 0]]),
      track(o.mouth.id, 'rotation.angle', [[0, 0], [0.5, 12, BOUNCE], [1.7, 12], [2.2, 0]]),
      track(o.mouth.id, 'scale.x', [[0, 0.8], [0.5, 1.12], [1.7, 1.12], [2.2, 0.8]]),
    ],
  });
}

/** 哭：闭眼 + 双泪连续下落 */
export function createCryingScene(): Scene {
  return buildScene({
    name: '哭',
    stateName: '哭',
    duration: 2.0,
    objects: [
      // flipped crescents read as eyes squeezed shut
      ...eyes(55, 44, 40, 'crescent', true).map((e) => ({ ...e, props: { flipV: true } })),
      { name: 'tear_l', type: 'teardrop', x: 66, y: 80, w: 14, h: 18, asPath: true, props: { opacity: 0 } },
      { name: 'tear_r', type: 'teardrop', x: 177, y: 80, w: 14, h: 18, asPath: true, props: { opacity: 0 } },
      { name: 'mouth', type: 'ellipse', x: 115, y: 95, w: 26, h: 17 },
    ],
    tracks: (o) => [
      // shaking with sobs
      track(o.eye_l.id, 'translation.y', oscillate(2.0, 5, -2, 2), 'linear'),
      track(o.eye_r.id, 'translation.y', oscillate(2.0, 5, 2, -2), 'linear'),
      // two tears on offset phases so the stream never stops
      track(o.tear_l.id, 'opacity', [[0, 1], [0.85, 1], [0.9, 0], [1.0, 1], [2.0, 1]], 'linear'),
      track(o.tear_l.id, 'translation.y', [[0, 0], [0.85, 30], [0.9, 0], [1.9, 30]], 'easeIn'),
      track(o.tear_r.id, 'opacity', [[0, 0], [0.45, 1], [1.3, 1], [1.35, 0], [1.45, 1], [2.0, 1]], 'linear'),
      track(o.tear_r.id, 'translation.y', [[0.45, 0], [1.3, 30], [1.35, 0], [2.0, 22]], 'easeIn'),
      track(o.mouth.id, 'scale.y', oscillate(2.0, 5, 0.8, 1.3)),
    ],
  });
}

/** 大笑：眼弯成缝 + 嘴大张震动 */
export function createLaughingScene(): Scene {
  return buildScene({
    name: '大笑',
    stateName: '大笑',
    duration: 1.4,
    objects: [
      ...eyes(55, 32, 44, 'crescent', true),
      { name: 'mouth', type: 'ellipse', x: 105, y: 87, w: 47, h: 30 },
    ],
    tracks: (o) => [
      // whole face bobs on each laugh beat
      track(o.eye_l.id, 'translation.y', oscillate(1.4, 4, 0, -5), 'linear'),
      track(o.eye_r.id, 'translation.y', oscillate(1.4, 4, 0, -5), 'linear'),
      track(o.eye_l.id, 'scale.x', oscillate(1.4, 4, 1, 1.08)),
      track(o.eye_r.id, 'scale.x', oscillate(1.4, 4, 1, 1.08)),
      track(o.mouth.id, 'scale.y', [[0, 1], [0.175, 0.6], [0.35, 1], [0.525, 0.6], [0.7, 1], [0.875, 0.6], [1.05, 1], [1.225, 0.6], [1.4, 1]]),
      track(o.mouth.id, 'scale.x', [[0, 1], [0.35, 1.12], [0.7, 1], [1.05, 1.12], [1.4, 1]]),
    ],
  });
}

/** 害怕：瞳孔缩小 + 高频颤抖 */
export function createScaredScene(): Scene {
  return buildScene({
    name: '害怕',
    stateName: '害怕',
    duration: 1.8,
    objects: [
      ...eyes(62, 55, 32),
      ...pupils(15, 62, 55, 32),
      { name: 'mouth', type: 'ellipse', x: 117, y: 99, w: 21, h: 13 },
    ],
    tracks: (o) => [
      // eyes widen, pupils shrink to pinpricks
      track(o.eye_l.id, 'scale.x', [[0, 1], [0.25, 1.16, SNAP], [1.4, 1.16], [1.8, 1]]),
      track(o.eye_r.id, 'scale.x', [[0, 1], [0.25, 1.16, SNAP], [1.4, 1.16], [1.8, 1]]),
      track(o.pupil_l.id, 'scale.x', [[0, 1.4], [0.25, 0.65, SNAP], [1.4, 0.65], [1.8, 1.4]]),
      track(o.pupil_l.id, 'scale.y', [[0, 1.4], [0.25, 0.65, SNAP], [1.4, 0.65], [1.8, 1.4]]),
      track(o.pupil_r.id, 'scale.x', [[0, 1.4], [0.25, 0.65, SNAP], [1.4, 0.65], [1.8, 1.4]]),
      track(o.pupil_r.id, 'scale.y', [[0, 1.4], [0.25, 0.65, SNAP], [1.4, 0.65], [1.8, 1.4]]),
      // fast jitter — high frequency is what makes fear read differently from sadness
      track(o.eye_l.id, 'translation.x', oscillate(1.8, 12, -2, 2), 'linear'),
      track(o.eye_r.id, 'translation.x', oscillate(1.8, 12, 2, -2), 'linear'),
      track(o.mouth.id, 'scale.y', oscillate(1.8, 6, 1, 1.5), 'linear'),
    ],
  });
}

/** 眨单眼：一只眼闭合 + 另一只微弯 */
export function createWinkScene(): Scene {
  return buildScene({
    name: '眨单眼',
    stateName: '眨单眼',
    duration: 1.8,
    objects: [
      ...eyes(55, 49, 38),
      { name: 'mouth', type: 'arc', x: 107, y: 93, w: 43, h: 17, asPath: true, props: { flipV: true } },
    ],
    tracks: (o) => [
      // left eye snaps shut and reopens; the right only narrows a little
      track(o.eye_l.id, 'scale.y', [[0, 1], [0.5, 0.08, SNAP], [0.72, 0.08], [0.95, 1, BOUNCE], [1.8, 1]]),
      track(o.eye_r.id, 'scale.y', [[0, 1], [0.5, 0.86], [0.95, 1], [1.8, 1]]),
      track(o.eye_l.id, 'scale.x', [[0, 1], [0.5, 1.08], [0.95, 1], [1.8, 1]]),
      track(o.mouth.id, 'scale.x', [[0, 0.9], [0.5, 1.15], [0.95, 0.9], [1.8, 0.9]]),
    ],
  });
}

/* ============================================================
   行为
   ============================================================ */

/** 左右张望：瞳孔扫视 + 眼睛跟随微动 */
export function createLookAroundScene(): Scene {
  return buildScene({
    name: '左右张望',
    stateName: '张望',
    duration: 3.0,
    objects: [...eyes(58, 51, 38), ...pupils(23, 58, 51, 38)],
    tracks: (o) => [
      // hold at each extreme so it reads as looking, not sliding
      track(o.pupil_l.id, 'translation.x', [[0, 0], [0.5, -13], [1.1, -13], [1.6, 13], [2.2, 13], [2.7, 0], [3.0, 0]]),
      track(o.pupil_r.id, 'translation.x', [[0, 0], [0.5, -13], [1.1, -13], [1.6, 13], [2.2, 13], [2.7, 0], [3.0, 0]]),
      track(o.eye_l.id, 'translation.x', [[0, 0], [0.5, -3], [1.1, -3], [1.6, 3], [2.2, 3], [2.7, 0], [3.0, 0]]),
      track(o.eye_r.id, 'translation.x', [[0, 0], [0.5, -3], [1.1, -3], [1.6, 3], [2.2, 3], [2.7, 0], [3.0, 0]]),
      // a blink covers the direction change
      track(o.eye_l.id, 'scale.y', [[1.3, 1], [1.4, 0.15], [1.5, 1], [3.0, 1]]),
      track(o.eye_r.id, 'scale.y', [[1.3, 1], [1.4, 0.15], [1.5, 1], [3.0, 1]]),
    ],
  });
}

/** 点头：整体上下 + 触底压缩 */
export function createNodScene(): Scene {
  return buildScene({
    name: '点头',
    stateName: '点头',
    duration: 1.6,
    objects: [...eyes(55, 49, 36), ...pupils(21, 55, 49, 36)],
    tracks: (o) => {
      const down: import('./builder').KF[] = [[0, 0], [0.4, 14, SNAP], [0.8, 0], [1.2, 14, SNAP], [1.6, 0]];
      return [
        track(o.eye_l.id, 'translation.y', down),
        track(o.eye_r.id, 'translation.y', down),
        track(o.pupil_l.id, 'translation.y', down),
        track(o.pupil_r.id, 'translation.y', down),
        // squash at the bottom of each nod
        track(o.eye_l.id, 'scale.y', [[0, 1], [0.4, 0.84], [0.8, 1], [1.2, 0.84], [1.6, 1]]),
        track(o.eye_r.id, 'scale.y', [[0, 1], [0.4, 0.84], [0.8, 1], [1.2, 0.84], [1.6, 1]]),
      ];
    },
  });
}

/** 摇头：整体左右 + 反向拖尾 */
export function createShakeScene(): Scene {
  return buildScene({
    name: '摇头',
    stateName: '摇头',
    duration: 1.8,
    objects: [...eyes(55, 49, 38), ...pupils(21, 55, 49, 38)],
    tracks: (o) => {
      const side = oscillate(1.8, 3, -12, 12);
      return [
        track(o.eye_l.id, 'translation.x', side),
        track(o.eye_r.id, 'translation.x', side),
        // pupils lag slightly — drag makes the motion feel physical
        track(o.pupil_l.id, 'translation.x', oscillate(1.8, 3, -16, 16)),
        track(o.pupil_r.id, 'translation.x', oscillate(1.8, 3, -16, 16)),
        track(o.eye_l.id, 'scale.x', oscillate(1.8, 3, 0.92, 1.06)),
        track(o.eye_r.id, 'scale.x', oscillate(1.8, 3, 0.92, 1.06)),
      ];
    },
  });
}

/** 说话：嘴开合 + 眼睛偶尔眨 */
export function createTalkingScene(): Scene {
  return buildScene({
    name: '说话',
    stateName: '说话',
    duration: 2.0,
    objects: [
      ...eyes(51, 46, 34),
      { name: 'mouth', type: 'ellipse', x: 111, y: 91, w: 34, h: 21 },
    ],
    tracks: (o) => [
      // uneven mouth rhythm sounds more like speech than a steady flap
      track(o.mouth.id, 'scale.y', [[0, 0.35], [0.15, 1], [0.3, 0.4], [0.5, 0.9], [0.65, 0.3], [0.9, 1], [1.1, 0.35], [1.3, 0.8], [1.5, 0.3], [1.75, 0.95], [2.0, 0.35]], 'linear'),
      track(o.mouth.id, 'scale.x', [[0, 1], [0.3, 0.88], [0.65, 1.06], [1.1, 0.9], [1.5, 1.04], [2.0, 1]], 'linear'),
      track(o.eye_l.id, 'scale.y', [[0, 1], [1.0, 1], [1.08, 0.15], [1.16, 1], [2.0, 1]]),
      track(o.eye_r.id, 'scale.y', [[0, 1], [1.0, 1], [1.08, 0.15], [1.16, 1], [2.0, 1]]),
    ],
  });
}

/** 打哈欠：嘴慢慢张大 + 眼睛挤成缝 */
export function createYawnScene(): Scene {
  return buildScene({
    name: '打哈欠',
    stateName: '打哈欠',
    duration: 3.0,
    objects: [
      ...eyes(53, 47, 32),
      { name: 'mouth', type: 'ellipse', x: 107, y: 83, w: 43, h: 28 },
      { name: 'tear_l', type: 'teardrop', x: 47, y: 63, w: 12, h: 15, asPath: true, props: { opacity: 0 } },
    ],
    tracks: (o) => [
      // slow open, hold, quick close — that timing is what makes a yawn a yawn
      track(o.mouth.id, 'scale.y', [[0, 0.3], [1.3, 2.1], [2.0, 2.1], [2.5, 0.3], [3.0, 0.3]]),
      track(o.mouth.id, 'scale.x', [[0, 0.8], [1.3, 1.15], [2.0, 1.15], [2.5, 0.8], [3.0, 0.8]]),
      track(o.eye_l.id, 'scale.y', [[0, 1], [1.3, 0.12], [2.0, 0.12], [2.6, 1], [3.0, 1]]),
      track(o.eye_r.id, 'scale.y', [[0, 1], [1.3, 0.12], [2.0, 0.12], [2.6, 1], [3.0, 1]]),
      // squeezing the eyes shut pushes out a tear
      track(o.tear_l.id, 'opacity', [[1.4, 0], [1.7, 1], [2.3, 1], [2.55, 0]]),
      track(o.tear_l.id, 'translation.y', [[1.7, 0], [2.55, 18]], 'easeIn'),
    ],
  });
}

/* ============================================================
   状态提示
   ============================================================ */

/** WiFi 连接：三层弧依次点亮 */
export function createWifiScene(): Scene {
  return buildScene({
    name: 'WiFi 连接',
    stateName: '连接中',
    duration: 1.8,
    objects: [
      { name: 'dot', type: 'ellipse', x: 122, y: 91, w: 13, h: 11 },
      { name: 'arc_1', type: 'arc', x: 107, y: 70, w: 43, h: 23, asPath: true },
      { name: 'arc_2', type: 'arc', x: 92, y: 53, w: 73, h: 32, asPath: true },
      { name: 'arc_3', type: 'arc', x: 77, y: 34, w: 102, h: 44, asPath: true },
    ],
    tracks: (o) => [
      // staggered fade-in, then all reset — the classic connecting sweep
      track(o.arc_1.id, 'opacity', [[0, 0.2], [0.3, 1], [1.4, 1], [1.5, 0.2], [1.8, 0.2]], 'linear'),
      track(o.arc_2.id, 'opacity', [[0, 0.2], [0.3, 0.2], [0.6, 1], [1.4, 1], [1.5, 0.2], [1.8, 0.2]], 'linear'),
      track(o.arc_3.id, 'opacity', [[0, 0.2], [0.6, 0.2], [0.9, 1], [1.4, 1], [1.5, 0.2], [1.8, 0.2]], 'linear'),
      track(o.dot.id, 'scale.x', [[0, 1], [0.15, 1.3], [0.3, 1], [1.8, 1]]),
      track(o.dot.id, 'scale.y', [[0, 1], [0.15, 1.3], [0.3, 1], [1.8, 1]]),
    ],
  });
}

/** 成功：对勾弹出 + 眼睛变笑弧 */
export function createSuccessScene(): Scene {
  return buildScene({
    name: '成功',
    stateName: '成功',
    duration: 1.8,
    objects: [
      ...eyes(49, 28, 38, 'crescent', true),
      // a check mark built from two rotated bars
      { name: 'tick_short', type: 'rect', x: 102, y: 82, w: 19, h: 9, props: { rotation: { anchorX: 0.5, anchorY: 0.5, angle: 45 } } },
      { name: 'tick_long', type: 'rect', x: 115, y: 74, w: 36, h: 9, props: { rotation: { anchorX: 0.5, anchorY: 0.5, angle: -45 } } },
    ],
    tracks: (o) => [
      // the tick draws on: short stroke first, then the long one
      track(o.tick_short.id, 'scale.x', [[0, 0], [0.25, 1, SNAP], [1.8, 1]]),
      track(o.tick_long.id, 'scale.x', [[0, 0], [0.25, 0], [0.55, 1, SNAP], [1.8, 1]]),
      track(o.eye_l.id, 'scale.y', [[0, 0.5], [0.55, 1.15, BOUNCE], [1.4, 1.15], [1.8, 0.5]]),
      track(o.eye_r.id, 'scale.y', [[0, 0.5], [0.55, 1.15, BOUNCE], [1.4, 1.15], [1.8, 0.5]]),
      track(o.eye_l.id, 'translation.y', [[0, 4], [0.55, -4], [1.4, -4], [1.8, 4]]),
      track(o.eye_r.id, 'translation.y', [[0, 4], [0.55, -4], [1.4, -4], [1.8, 4]]),
    ],
  });
}

/** 错误：十字闪烁 + 左右猛摇 */
export function createErrorScene(): Scene {
  return buildScene({
    name: '错误',
    stateName: '错误',
    duration: 1.6,
    objects: [
      { name: 'eye_l', type: 'cross', x: 60, y: 42, w: 43, h: 38, asPath: true },
      { name: 'eye_r', type: 'cross', x: 154, y: 42, w: 43, h: 38, asPath: true },
      { name: 'mouth', type: 'rect', x: 111, y: 97, w: 34, h: 8 },
    ],
    tracks: (o) => [
      // hard on/off flashes read as an alarm on a 1-bit panel
      track(o.eye_l.id, 'opacity', [[0, 1], [0.2, 1], [0.25, 0.15], [0.45, 0.15], [0.5, 1], [1.6, 1]], 'linear'),
      track(o.eye_r.id, 'opacity', [[0, 1], [0.2, 1], [0.25, 0.15], [0.45, 0.15], [0.5, 1], [1.6, 1]], 'linear'),
      track(o.eye_l.id, 'translation.x', oscillate(1.6, 4, -7, 7), 'linear'),
      track(o.eye_r.id, 'translation.x', oscillate(1.6, 4, -7, 7), 'linear'),
      track(o.mouth.id, 'scale.x', [[0, 1], [0.4, 0.6], [0.8, 1], [1.6, 1]]),
    ],
  });
}

/** 温度过高：波浪上升 + 整体闪烁 */
export function createOverheatScene(): Scene {
  return buildScene({
    name: '温度过高',
    stateName: '过热',
    duration: 2.2,
    objects: [
      ...eyes(49, 32, 46),
      { name: 'wave_1', type: 'wave', x: 79, y: 91, w: 43, h: 17, asPath: true },
      { name: 'wave_2', type: 'wave', x: 134, y: 91, w: 43, h: 17, asPath: true },
    ],
    tracks: (o) => [
      // heat waves drift upward and fade, staggered
      track(o.wave_1.id, 'translation.y', [[0, 6], [1.1, -22], [1.15, 6], [2.2, -18]], 'linear'),
      track(o.wave_1.id, 'opacity', [[0, 0], [0.3, 0.9], [1.05, 0], [1.15, 0], [1.45, 0.9], [2.15, 0], [2.2, 0]], 'linear'),
      track(o.wave_2.id, 'translation.y', [[0, -8], [0.55, -24], [0.6, 8], [1.7, -22], [2.2, -6]], 'linear'),
      track(o.wave_2.id, 'opacity', [[0, 0.6], [0.5, 0], [0.6, 0], [0.9, 0.9], [1.65, 0], [1.75, 0], [2.2, 0.5]], 'linear'),
      // eyes strain: narrow and pulse
      track(o.eye_l.id, 'scale.y', oscillate(2.2, 4, 1, 0.72)),
      track(o.eye_r.id, 'scale.y', oscillate(2.2, 4, 1, 0.72)),
    ],
  });
}

/** 静音：波浪被斜线划掉 */
export function createMuteScene(): Scene {
  return buildScene({
    name: '静音',
    stateName: '静音',
    duration: 2.0,
    objects: [
      ...eyes(47, 38, 38),
      { name: 'wave', type: 'wave', x: 90, y: 83, w: 77, h: 23, asPath: true },
      {
        name: 'slash',
        type: 'rect',
        x: 84,
        y: 94,
        w: 76,
        h: 8,
        props: { rotation: { anchorX: 0.5, anchorY: 0.5, angle: -22 } },
      },
    ],
    tracks: (o) => [
      // the wave tries to sound, the slash cuts across and stays
      track(o.wave.id, 'opacity', [[0, 0.9], [0.6, 0.3], [1.4, 0.3], [2.0, 0.9]]),
      track(o.wave.id, 'scale.y', [[0, 1], [0.5, 0.5], [1.4, 0.5], [2.0, 1]]),
      track(o.slash.id, 'scale.x', [[0, 0], [0.45, 1, SNAP], [1.6, 1], [1.9, 0], [2.0, 0]]),
      track(o.eye_l.id, 'scale.y', [[0, 1], [0.5, 0.6], [1.4, 0.6], [2.0, 1]]),
      track(o.eye_r.id, 'scale.y', [[0, 1], [0.5, 0.6], [1.4, 0.6], [2.0, 1]]),
    ],
  });
}

/** 待机呼吸：极慢的明暗与缩放，适合长时间待机 */
export function createIdleBreathScene(): Scene {
  return buildScene({
    name: '待机呼吸',
    stateName: '待机',
    duration: 4.0,
    objects: [...eyes(55, 49, 38), ...pupils(21, 55, 49, 38)],
    tracks: (o) => [
      // very slow, low-amplitude — a screen that looks alive without demanding attention
      track(o.eye_l.id, 'scale.y', [[0, 1], [2.0, 0.9], [4.0, 1]]),
      track(o.eye_r.id, 'scale.y', [[0, 1], [2.0, 0.9], [4.0, 1]]),
      track(o.eye_l.id, 'opacity', [[0, 1], [2.0, 0.82], [4.0, 1]]),
      track(o.eye_r.id, 'opacity', [[0, 1], [2.0, 0.82], [4.0, 1]]),
      // one slow blink near the end of the cycle
      track(o.pupil_l.id, 'scale.y', [[0, 1], [3.4, 1], [3.55, 0.2], [3.7, 1], [4.0, 1]]),
      track(o.pupil_r.id, 'scale.y', [[0, 1], [3.4, 1], [3.55, 0.2], [3.7, 1], [4.0, 1]]),
      track(o.pupil_l.id, 'translation.y', [[0, 0], [2.0, 2], [4.0, 0]]),
      track(o.pupil_r.id, 'translation.y', [[0, 0], [2.0, 2], [4.0, 0]]),
    ],
  });
}

/** 加速/冲刺：速度线向后掠 */
export function createDashScene(): Scene {
  return buildScene({
    name: '冲刺',
    stateName: '冲刺',
    duration: 1.0,
    objects: [
      ...eyes(47, 38, 42),
      { name: 'line_1', type: 'pill', x: 188, y: 38, w: 43, h: 6 },
      { name: 'line_2', type: 'pill', x: 188, y: 59, w: 32, h: 6 },
      { name: 'line_3', type: 'pill', x: 188, y: 80, w: 38, h: 6 },
    ],
    tracks: (o) => [
      // lines sweep past on offset phases to imply speed
      track(o.line_1.id, 'translation.x', [[0, 40], [0.5, -190], [0.5001, 40], [1.0, -190]], 'linear'),
      track(o.line_2.id, 'translation.x', [[0, -60], [0.35, -190], [0.3501, 40], [0.85, -190], [1.0, -230]], 'linear'),
      track(o.line_3.id, 'translation.x', [[0, -120], [0.25, -190], [0.2501, 40], [0.75, -190], [1.0, -260]], 'linear'),
      // eyes lean into the motion
      track(o.eye_l.id, 'scale.x', [[0, 1.15], [0.5, 1.05], [1.0, 1.15]]),
      track(o.eye_r.id, 'scale.x', [[0, 1.15], [0.5, 1.05], [1.0, 1.15]]),
      track(o.eye_l.id, 'translation.x', [[0, -4], [0.5, 2], [1.0, -4]]),
      track(o.eye_r.id, 'translation.x', [[0, -4], [0.5, 2], [1.0, -4]]),
    ],
  });
}

/** 扫描：一条亮线上下扫过 */
export function createScanScene(): Scene {
  return buildScene({
    name: '扫描',
    stateName: '扫描',
    duration: 2.0,
    objects: [
      ...eyes(51, 46, 40),
      { name: 'beam', type: 'rect', x: 21, y: 28, w: 213, h: 5 },
    ],
    tracks: (o) => [
      track(o.beam.id, 'translation.y', [[0, 0], [1.0, 74], [2.0, 0]], 'linear'),
      track(o.beam.id, 'opacity', [[0, 0.35], [0.5, 1], [1.0, 0.35], [1.5, 1], [2.0, 0.35]], 'linear'),
      // eyes flash as the beam crosses them
      track(o.eye_l.id, 'opacity', [[0, 1], [0.5, 0.55], [1.0, 1], [1.5, 0.55], [2.0, 1]], 'linear'),
      track(o.eye_r.id, 'opacity', [[0, 1], [0.5, 0.55], [1.0, 1], [1.5, 0.55], [2.0, 1]], 'linear'),
      track(o.eye_l.id, 'scale.x', [[0, 1], [1.0, 1.06], [2.0, 1]]),
      track(o.eye_r.id, 'scale.x', [[0, 1], [1.0, 1.06], [2.0, 1]]),
    ],
  });
}

/** 变形演示：椭圆 → 星形 → 爱心，展示路径形变 */
export function createMorphCycleScene(): Scene {
  return buildScene({
    name: '形变循环',
    stateName: '形变',
    duration: 3.0,
    objects: [
      { name: 'eye_l', type: 'ellipse', x: 53, y: 36, w: 58, h: 51, asPath: true },
      { name: 'eye_r', type: 'ellipse', x: 145, y: 36, w: 58, h: 51, asPath: true },
    ],
    tracks: (o) => [
      // scale pulses mark each morph beat; add path keyframes in the editor to extend
      track(o.eye_l.id, 'scale.x', [[0, 1], [1.0, 1.12], [2.0, 0.92], [3.0, 1]]),
      track(o.eye_l.id, 'scale.y', [[0, 1], [1.0, 0.92], [2.0, 1.12], [3.0, 1]]),
      track(o.eye_r.id, 'scale.x', [[0, 1], [1.0, 0.92], [2.0, 1.12], [3.0, 1]]),
      track(o.eye_r.id, 'scale.y', [[0, 1], [1.0, 1.12], [2.0, 0.92], [3.0, 1]]),
      track(o.eye_l.id, 'rotation.angle', [[0, 0], [1.5, 12], [3.0, 0]]),
      track(o.eye_r.id, 'rotation.angle', [[0, 0], [1.5, -12], [3.0, 0]]),
    ],
  });
}
