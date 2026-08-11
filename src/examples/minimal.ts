import { ObjType, Scene } from '../model/schema';
import { ANTICIPATE, CANVAS, KF, ObjSpec, SNAP, buildScene, oscillate, track } from './builder';

/**
 * Minimal-geometry set: no eyes, no face, no anthropomorphism.
 *
 * State is carried by position, rhythm, count and weight instead of by
 * expression. Two constraints drive every number here:
 *
 *  - The device is 128x64, so the 256x128 canvas halves on export. Anything
 *    thinner than ~6px here becomes <3px there and starts breaking up.
 *  - There is no grey. Fades below the 128 threshold simply vanish, so state
 *    changes are carried by motion and hard cuts rather than by opacity ramps.
 */

const CX = CANVAS.w / 2;
const CY = CANVAS.h / 2;

/** minimum stroke that survives the 2:1 downscale */
const STROKE = 8;

function dot(name: string, size: number, x = CX, y = CY, opacity = 1): ObjSpec {
  return {
    name,
    type: 'ellipse',
    x: Math.round(x - size / 2),
    y: Math.round(y - size / 2),
    w: size,
    h: size,
    props: { opacity },
  };
}

function bar(name: string, w: number, h: number, x = CX, y = CY, opacity = 1): ObjSpec {
  return {
    name,
    type: 'rect',
    x: Math.round(x - w / 2),
    y: Math.round(y - h / 2),
    w,
    h,
    props: { opacity },
  };
}

function shape(name: string, type: ObjType, w: number, h: number, x = CX, y = CY, opacity = 1): ObjSpec {
  return {
    name,
    type,
    x: Math.round(x - w / 2),
    y: Math.round(y - h / 2),
    w,
    h,
    props: { opacity },
    asPath: true,
  };
}

/** a white ring: outer disc with a black disc punched into it */
function ring(base: string, outer: number, thickness: number, x = CX, y = CY, opacity = 1): ObjSpec[] {
  return [
    dot(`${base}_outer`, outer, x, y, opacity),
    { ...dot(`${base}_inner`, Math.max(4, outer - thickness * 2), x, y, opacity), props: { color: '#000000', opacity } },
  ];
}

/** evenly spaced dots centred on the canvas */
function dotRow(count: number, size: number, gap: number, y = CY): ObjSpec[] {
  const span = count * size + (count - 1) * gap;
  const start = CX - span / 2 + size / 2;
  return Array.from({ length: count }, (_, i) => dot(`dot_${i + 1}`, size, start + i * (size + gap), y));
}

/** vertical bars for level meters / equalisers */
function barRow(count: number, w: number, h: number, gap: number, y = CY): ObjSpec[] {
  const span = count * w + (count - 1) * gap;
  const start = CX - span / 2 + w / 2;
  return Array.from({ length: count }, (_, i) => bar(`bar_${i + 1}`, w, h, start + i * (w + gap), y));
}

/* ============================================================
   基础状态
   ============================================================ */

/** 待机：单点极慢呼吸。屏幕活着，但不索取注意力 */
export function createIdlePulseScene(): Scene {
  return buildScene({
    name: '待机脉冲',
    stateName: '待机',
    duration: 4.0,
    objects: [dot('core', 20)],
    tracks: (o) => [
      // amplitude deliberately small: this runs for hours
      track(o.core.id, 'scale.x', [[0, 1], [2.0, 1.5], [4.0, 1]]),
      track(o.core.id, 'scale.y', [[0, 1], [2.0, 1.5], [4.0, 1]]),
    ],
  });
}

/** 唤醒：一点分裂为二并弹开 —— 从单一到成对，暗示"注意力打开" */
export function createWakeScene(): Scene {
  return buildScene({
    name: '唤醒',
    stateName: '唤醒',
    duration: 1.6,
    objects: [dot('left', 22), dot('right', 22)],
    tracks: (o) => [
      // both start stacked at centre, then separate with overshoot
      track(o.left.id, 'translation.x', [[0, 0], [0.2, 6, ANTICIPATE], [0.5, -46, SNAP], [0.7, -40], [1.6, -40]]),
      track(o.right.id, 'translation.x', [[0, 0], [0.2, -6, ANTICIPATE], [0.5, 46, SNAP], [0.7, 40], [1.6, 40]]),
      track(o.left.id, 'scale.x', [[0, 1], [0.5, 1.35], [0.8, 1], [1.6, 1]]),
      track(o.right.id, 'scale.x', [[0, 1], [0.5, 1.35], [0.8, 1], [1.6, 1]]),
    ],
  });
}

/** 休眠：横向压成一条线后收缩至消失 */
export function createSleepScene(): Scene {
  return buildScene({
    name: '休眠',
    stateName: '休眠',
    duration: 2.6,
    objects: [bar('line', 120, STROKE * 2)],
    tracks: (o) => [
      // collapse vertically first, then horizontally — reads as powering down
      track(o.line.id, 'scale.y', [[0, 1], [0.8, 0.35], [2.6, 0.35]]),
      track(o.line.id, 'scale.x', [[0, 1], [0.8, 1], [1.9, 0.06], [2.6, 0.06]]),
      track(o.line.id, 'opacity', [[0, 1], [1.9, 1], [2.1, 0], [2.6, 0]], 'linear'),
    ],
  });
}

/** 启动：环从中心扩散，一圈接一圈 */
export function createBootScene(): Scene {
  return buildScene({
    name: '启动',
    stateName: '启动',
    duration: 2.0,
    objects: [...ring('r1', 40, STROKE, CX, CY, 0), ...ring('r2', 40, STROKE, CX, CY, 0), dot('core', 14)],
    tracks: (o) => {
      const expand = (base: string, delay: number): ReturnType<typeof track>[] => [
        track(o[`${base}_outer`].id, 'scale.x', [[delay, 0.2], [delay + 1.0, 2.6]], 'easeOut'),
        track(o[`${base}_outer`].id, 'scale.y', [[delay, 0.2], [delay + 1.0, 2.6]], 'easeOut'),
        track(o[`${base}_inner`].id, 'scale.x', [[delay, 0.2], [delay + 1.0, 2.6]], 'easeOut'),
        track(o[`${base}_inner`].id, 'scale.y', [[delay, 0.2], [delay + 1.0, 2.6]], 'easeOut'),
        // hard cut off rather than fade: a dim ring would just disappear anyway
        track(o[`${base}_outer`].id, 'opacity', [[delay, 1], [delay + 0.85, 1], [delay + 0.9, 0], [2.0, 0]], 'linear'),
        track(o[`${base}_inner`].id, 'opacity', [[delay, 1], [delay + 0.85, 1], [delay + 0.9, 0], [2.0, 0]], 'linear'),
      ];
      return [
        ...expand('r1', 0),
        ...expand('r2', 0.5),
        track(o.core.id, 'scale.x', [[0, 0], [0.3, 1, SNAP], [2.0, 1]]),
        track(o.core.id, 'scale.y', [[0, 0], [0.3, 1, SNAP], [2.0, 1]]),
      ];
    },
  });
}

/* ============================================================
   处理 / 运算
   ============================================================ */

/** 思考：三点依次点亮，最克制的等待指示 */
export function createThinkingScene(): Scene {
  return buildScene({
    name: '思考',
    stateName: '思考',
    duration: 1.5,
    objects: dotRow(3, 18, 26),
    tracks: (o) => {
      const phase = (i: number): KF[] => {
        const t = i * 0.25;
        // guard i === 0: a leading [0, ...] would duplicate the [t, ...] timestamp
        const keys: KF[] = t > 0 ? [[0, 0.25]] : [];
        keys.push([t, 0.25], [t + 0.12, 1], [t + 0.4, 0.25], [1.5, 0.25]);
        return keys;
      };
      return [
        track(o.dot_1.id, 'opacity', phase(0), 'linear'),
        track(o.dot_2.id, 'opacity', phase(1), 'linear'),
        track(o.dot_3.id, 'opacity', phase(2), 'linear'),
        // a slight lift alongside the brightening reads better on 1-bit
        track(o.dot_1.id, 'translation.y', [[0, 0], [0.12, -7], [0.4, 0], [1.5, 0]]),
        track(o.dot_2.id, 'translation.y', [[0, 0], [0.25, 0], [0.37, -7], [0.65, 0], [1.5, 0]]),
        track(o.dot_3.id, 'translation.y', [[0, 0], [0.5, 0], [0.62, -7], [0.9, 0], [1.5, 0]]),
      ];
    },
  });
}

/** 运算：方块顺时针跳位 */
export function createComputingScene(): Scene {
  const s = 22;
  const off = 26;
  return buildScene({
    name: '运算',
    stateName: '运算',
    duration: 1.6,
    objects: [bar('block', s, s, CX - off, CY - off)],
    tracks: (o) => [
      // four discrete positions, hard steps — mechanical, not organic
      track(
        o.block.id,
        'translation.x',
        [[0, 0], [0.38, 0], [0.4, off * 2], [0.78, off * 2], [0.8, off * 2], [1.18, off * 2], [1.2, 0], [1.58, 0], [1.6, 0]],
        'linear',
      ),
      track(
        o.block.id,
        'translation.y',
        [[0, 0], [0.78, 0], [0.8, off * 2], [1.18, off * 2], [1.2, off * 2], [1.58, off * 2], [1.6, 0]],
        'linear',
      ),
    ],
  });
}

/** 进度：横条从左填满 */
export function createProgressScene(): Scene {
  const w = 170;
  return buildScene({
    name: '进度',
    stateName: '进度',
    duration: 2.4,
    objects: [
      bar('frame_top', w, STROKE, CX, CY - 18),
      bar('frame_bottom', w, STROKE, CX, CY + 18),
      bar('fill', w, 20, CX, CY),
    ],
    tracks: (o) => [
      // scale from the left edge so it fills rather than grows from centre
      track(o.fill.id, 'frame.w', [[0, 6], [2.2, w], [2.3, 6], [2.4, 6]], 'linear'),
      track(o.fill.id, 'frame.x', [[0, CX - w / 2], [2.4, CX - w / 2]], 'linear'),
      track(o.frame_top.id, 'opacity', [[0, 0.55], [1.2, 1], [2.4, 0.55]]),
      track(o.frame_bottom.id, 'opacity', [[0, 0.55], [1.2, 1], [2.4, 0.55]]),
    ],
  });
}

/** 载入：弧形绕圈 */
export function createSpinnerScene(): Scene {
  return buildScene({
    name: '载入',
    stateName: '载入',
    duration: 1.2,
    objects: [shape('arc', 'arc', 84, 42, CX, CY), ...ring('track', 84, STROKE - 2, CX, CY, 0.3)],
    tracks: (o) => [
      track(o.arc.id, 'rotation.angle', [[0, 0, 'linear'], [1.2, 360, 'linear']]),
      // the faint track ring pulses so the spinner does not look like it is alone
      track(o.track_outer.id, 'opacity', [[0, 0.3], [0.6, 0.5], [1.2, 0.3]]),
      track(o.track_inner.id, 'opacity', [[0, 1], [1.2, 1]], 'linear'),
    ],
  });
}

/* ============================================================
   交互
   ============================================================ */

/** 监听：波形随输入起伏，中间高两侧低 */
export function createListeningScene(): Scene {
  return buildScene({
    name: '监听',
    stateName: '监听',
    duration: 1.8,
    objects: barRow(5, 14, 56, 16),
    tracks: (o) => {
      // each bar gets its own rhythm; identical phases would look like one object
      const shapes: number[][] = [
        [0.3, 0.7, 0.45, 0.9, 0.35],
        [0.6, 1.0, 0.5, 0.75, 0.55],
        [0.9, 0.5, 1.0, 0.6, 0.85],
        [0.55, 0.85, 0.6, 1.0, 0.5],
        [0.35, 0.6, 0.4, 0.7, 0.3],
      ];
      return shapes.map((seq, i) =>
        track(
          o[`bar_${i + 1}`].id,
          'scale.y',
          seq.map((v, k) => [Number(((k / (seq.length - 1)) * 1.8).toFixed(3)), v] as KF),
        ),
      );
    },
  });
}

/** 应答：波形规律脉动，比监听更整齐 —— 在说话而非在听 */
export function createSpeakingScene(): Scene {
  return buildScene({
    name: '应答',
    stateName: '应答',
    duration: 1.4,
    objects: barRow(7, 12, 48, 12),
    tracks: (o) =>
      Array.from({ length: 7 }, (_, i) => {
        // a travelling wave: phase offset proportional to distance from centre
        const d = Math.abs(i - 3);
        const peak = 1 - d * 0.16;
        const offset = d * 0.06;
        return track(o[`bar_${i + 1}`].id, 'scale.y', [
          [0, 0.3],
          [0.2 + offset, peak],
          [0.45 + offset, 0.35],
          [0.7 + offset, peak * 0.85],
          [0.95 + offset, 0.3],
          [1.4, 0.3],
        ]);
      }),
  });
}

/** 确认：一条线横扫而过后定格 */
export function createConfirmScene(): Scene {
  return buildScene({
    name: '确认',
    stateName: '确认',
    duration: 1.6,
    objects: [bar('sweep', 40, STROKE * 2), bar('result', 150, STROKE * 2, CX, CY, 0)],
    tracks: (o) => [
      // sweep left→right, then the full-width bar snaps on
      track(o.sweep.id, 'translation.x', [[0, -110], [0.5, 110]], 'easeOut'),
      track(o.sweep.id, 'opacity', [[0, 1], [0.45, 1], [0.5, 0], [1.6, 0]], 'linear'),
      track(o.result.id, 'opacity', [[0, 0], [0.48, 0], [0.5, 1], [1.4, 1], [1.45, 0], [1.6, 0]], 'linear'),
      track(o.result.id, 'scale.x', [[0.5, 0.2], [0.62, 1, SNAP], [1.4, 1], [1.6, 1]]),
    ],
  });
}

/** 否定：横线断成两段并下坠 */
export function createRejectScene(): Scene {
  return buildScene({
    name: '否定',
    stateName: '否定',
    duration: 1.4,
    objects: [bar('left', 74, STROKE * 2, CX - 40), bar('right', 74, STROKE * 2, CX + 40)],
    tracks: (o) => [
      // a single line splits and both halves drop away
      track(o.left.id, 'translation.x', [[0, 40], [0.22, 40], [0.4, 0, SNAP], [1.4, 0]]),
      track(o.right.id, 'translation.x', [[0, -40], [0.22, -40], [0.4, 0, SNAP], [1.4, 0]]),
      track(o.left.id, 'rotation.angle', [[0.4, 0], [0.8, -18, SNAP], [1.4, -18]]),
      track(o.right.id, 'rotation.angle', [[0.4, 0], [0.8, 18, SNAP], [1.4, 18]]),
      track(o.left.id, 'translation.y', [[0.4, 0], [0.9, 16], [1.4, 16]], 'easeIn'),
      track(o.right.id, 'translation.y', [[0.4, 0], [0.9, 16], [1.4, 16]], 'easeIn'),
    ],
  });
}

/** 询问：单点上下试探，末尾停在高位 */
export function createInquireScene(): Scene {
  return buildScene({
    name: '询问',
    stateName: '询问',
    duration: 2.0,
    objects: [dot('probe', 20), bar('base', 90, STROKE, CX, CY + 34, 0.4)],
    tracks: (o) => [
      // two tentative hops, then it holds up: an unresolved question
      track(o.probe.id, 'translation.y', [[0, 20], [0.35, -14, SNAP], [0.6, 8], [0.9, -22, SNAP], [1.2, -18], [2.0, -18]]),
      track(o.probe.id, 'scale.x', [[0, 1.2], [0.35, 0.85], [0.6, 1.15], [0.9, 0.85], [1.2, 1], [2.0, 1]]),
      track(o.probe.id, 'scale.y', [[0, 0.8], [0.35, 1.2], [0.6, 0.85], [0.9, 1.2], [1.2, 1], [2.0, 1]]),
      track(o.base.id, 'opacity', [[0, 0.4], [1.0, 0.7], [2.0, 0.4]]),
    ],
  });
}

/* ============================================================
   感知
   ============================================================ */

/** 扫描：亮线上下往复 */
export function createScanLineScene(): Scene {
  return buildScene({
    name: '扫描线',
    stateName: '扫描',
    duration: 2.0,
    objects: [
      bar('beam', CANVAS.w - 20, STROKE, CX, 22),
      bar('edge_top', CANVAS.w - 20, 6, CX, 14, 0.35),
      bar('edge_bottom', CANVAS.w - 20, 6, CX, CANVAS.h - 14, 0.35),
    ],
    tracks: (o) => [
      track(o.beam.id, 'translation.y', [[0, 0], [1.0, 84], [2.0, 0]], 'easeInOut'),
      // thickens at the turnarounds, where it visually lingers
      track(o.beam.id, 'scale.y', [[0, 1.4], [0.5, 1], [1.0, 1.4], [1.5, 1], [2.0, 1.4]]),
      track(o.edge_top.id, 'opacity', [[0, 0.8], [1.0, 0.3], [2.0, 0.8]]),
      track(o.edge_bottom.id, 'opacity', [[0, 0.3], [1.0, 0.8], [2.0, 0.3]]),
    ],
  });
}

/** 定位：十字准星收缩锁定 */
export function createTargetingScene(): Scene {
  return buildScene({
    name: '定位',
    stateName: '定位',
    duration: 2.2,
    objects: [
      shape('cross', 'cross', 90, 90, CX, CY),
      ...ring('lock', 60, STROKE - 2, CX, CY, 0),
    ],
    tracks: (o) => [
      // closes in, holds, then releases
      track(o.cross.id, 'scale.x', [[0, 1.5], [0.9, 0.75, SNAP], [1.7, 0.75], [2.2, 1.5]]),
      track(o.cross.id, 'scale.y', [[0, 1.5], [0.9, 0.75, SNAP], [1.7, 0.75], [2.2, 1.5]]),
      track(o.cross.id, 'rotation.angle', [[0, 0], [0.9, 45, SNAP], [1.7, 45], [2.2, 0]]),
      track(o.lock_outer.id, 'opacity', [[0, 0], [0.88, 0], [0.9, 1], [1.7, 1], [1.75, 0], [2.2, 0]], 'linear'),
      track(o.lock_inner.id, 'opacity', [[0, 1], [2.2, 1]], 'linear'),
      track(o.lock_outer.id, 'scale.x', [[0.9, 1.6], [1.05, 1, SNAP], [2.2, 1]]),
      track(o.lock_outer.id, 'scale.y', [[0.9, 1.6], [1.05, 1, SNAP], [2.2, 1]]),
    ],
  });
}

/** 追踪：点横向游走，标尺跟随 */
export function createTrackingScene(): Scene {
  return buildScene({
    name: '追踪',
    stateName: '追踪',
    duration: 3.0,
    objects: [
      dot('marker', 18),
      bar('rail', CANVAS.w - 40, 6, CX, CY, 0.35),
      bar('tick', STROKE, 30, CX, CY, 0.8),
    ],
    tracks: (o) => {
      // marker wanders with holds; the tick chases it with a lag
      const path: KF[] = [[0, -80], [0.7, -80], [1.1, 30], [1.6, 30], [2.0, -20], [2.4, 70], [3.0, -80]];
      const lag: KF[] = [[0, -80], [0.8, -80], [1.25, 30], [1.7, 30], [2.15, -20], [2.55, 70], [3.0, -80]];
      return [
        track(o.marker.id, 'translation.x', path, SNAP),
        track(o.tick.id, 'translation.x', lag),
        track(o.marker.id, 'scale.x', [[0, 1], [1.1, 1.3], [1.6, 1], [2.4, 1.3], [3.0, 1]]),
        track(o.rail.id, 'opacity', [[0, 0.35], [1.5, 0.6], [3.0, 0.35]]),
      ];
    },
  });
}

/** 检出：环形脉冲由内向外扩散两轮 */
export function createDetectedScene(): Scene {
  return buildScene({
    name: '检出',
    stateName: '检出',
    duration: 1.8,
    objects: [dot('core', 22), ...ring('p1', 46, STROKE, CX, CY, 0), ...ring('p2', 46, STROKE, CX, CY, 0)],
    tracks: (o) => {
      const pulse = (base: string, delay: number) => [
        track(o[`${base}_outer`].id, 'scale.x', [[delay, 0.5], [delay + 0.8, 2.4]], 'easeOut'),
        track(o[`${base}_outer`].id, 'scale.y', [[delay, 0.5], [delay + 0.8, 2.4]], 'easeOut'),
        track(o[`${base}_inner`].id, 'scale.x', [[delay, 0.5], [delay + 0.8, 2.4]], 'easeOut'),
        track(o[`${base}_inner`].id, 'scale.y', [[delay, 0.5], [delay + 0.8, 2.4]], 'easeOut'),
        track(o[`${base}_outer`].id, 'opacity', [[delay, 1], [delay + 0.7, 1], [delay + 0.75, 0], [1.8, 0]], 'linear'),
        track(o[`${base}_inner`].id, 'opacity', [[delay, 1], [delay + 0.7, 1], [delay + 0.75, 0], [1.8, 0]], 'linear'),
      ];
      return [
        ...pulse('p1', 0),
        ...pulse('p2', 0.45),
        track(o.core.id, 'scale.x', [[0, 1], [0.12, 1.4, SNAP], [0.4, 1], [1.8, 1]]),
        track(o.core.id, 'scale.y', [[0, 1], [0.12, 1.4, SNAP], [0.4, 1], [1.8, 1]]),
      ];
    },
  });
}

/* ============================================================
   告警
   ============================================================ */

/** 错误：硬切闪烁 —— 单色屏上唯一读得出"紧急"的手法 */
export function createErrorFlashScene(): Scene {
  return buildScene({
    name: '故障',
    stateName: '故障',
    duration: 1.2,
    objects: [shape('mark', 'cross', 70, 70, CX, CY), bar('under', 140, STROKE, CX, CY + 44, 0)],
    tracks: (o) => [
      // no fades: below threshold a dim frame is simply gone, so cut hard
      track(
        o.mark.id,
        'opacity',
        [[0, 1], [0.16, 1], [0.18, 0], [0.32, 0], [0.34, 1], [0.5, 1], [0.52, 0], [0.66, 0], [0.68, 1], [1.2, 1]],
        'linear',
      ),
      track(o.mark.id, 'scale.x', [[0, 1.15], [0.34, 1], [0.68, 1.1], [1.2, 1]]),
      track(o.mark.id, 'scale.y', [[0, 1.15], [0.34, 1], [0.68, 1.1], [1.2, 1]]),
      track(o.under.id, 'opacity', [[0, 0], [0.68, 0], [0.7, 1], [1.2, 1]], 'linear'),
    ],
  });
}

/** 警告：斜条纹平移，工业危险带 */
export function createWarningScene(): Scene {
  const stripe = (i: number) =>
    bar(`stripe_${i}`, 16, 96, CX - 96 + i * 34, CY);
  return buildScene({
    name: '警告',
    stateName: '警告',
    duration: 1.6,
    objects: [0, 1, 2, 3, 4, 5].map(stripe).map((s) => ({ ...s, props: { ...s.props } })),
    tracks: (o) =>
      [0, 1, 2, 3, 4, 5].flatMap((i) => [
        // continuous slide by exactly one pitch, so the loop is seamless
        track(o[`stripe_${i}`].id, 'translation.x', [[0, 0, 'linear'], [1.6, 34, 'linear']]),
        track(o[`stripe_${i}`].id, 'rotation.angle', [[0, 20], [1.6, 20]], 'linear'),
      ]),
  });
}

/** 过载：高频抖动 + 电平顶格 */
export function createOverloadScene(): Scene {
  return buildScene({
    name: '过载',
    stateName: '过载',
    duration: 1.4,
    objects: [...barRow(6, 16, 70, 14), bar('cap', 150, STROKE, CX, CY - 44, 0)],
    tracks: (o) => [
      ...Array.from({ length: 6 }, (_, i) =>
        track(o[`bar_${i + 1}`].id, 'scale.y', oscillate(1.4, 5 + i, 0.75, 1.05), 'linear'),
      ),
      ...Array.from({ length: 6 }, (_, i) =>
        track(o[`bar_${i + 1}`].id, 'translation.x', oscillate(1.4, 9, -2, 2), 'linear'),
      ),
      // the ceiling bar blinks whenever the meters slam into it
      track(o.cap.id, 'opacity', [[0, 0], [0.2, 1], [0.35, 0], [0.55, 1], [0.7, 0], [0.9, 1], [1.05, 0], [1.25, 1], [1.4, 0]], 'linear'),
    ],
  });
}

/** 低电：单条缓慢缩短，末尾闪两下 */
export function createLowPowerScene(): Scene {
  const w = 140;
  return buildScene({
    name: '低电',
    stateName: '低电',
    duration: 3.2,
    objects: [
      bar('shell_l', STROKE, 44, CX - w / 2, CY, 0.6),
      bar('shell_r', STROKE, 44, CX + w / 2, CY, 0.6),
      bar('level', w - 24, 28, CX, CY),
    ],
    tracks: (o) => [
      // drains, then flickers at the end
      track(o.level.id, 'frame.w', [[0, w - 24], [2.2, 20], [3.2, 20]], 'linear'),
      track(o.level.id, 'frame.x', [[0, CX - w / 2 + 12], [3.2, CX - w / 2 + 12]], 'linear'),
      track(o.level.id, 'opacity', [[0, 1], [2.3, 1], [2.4, 0], [2.55, 1], [2.7, 0], [2.9, 1], [3.2, 1]], 'linear'),
      track(o.shell_l.id, 'opacity', [[0, 0.6], [1.6, 0.9], [3.2, 0.6]]),
      track(o.shell_r.id, 'opacity', [[0, 0.6], [1.6, 0.9], [3.2, 0.6]]),
    ],
  });
}

/** 连接：三段弧依次点亮，信号强度 */
export function createLinkScene(): Scene {
  return buildScene({
    name: '连接',
    stateName: '连接',
    duration: 1.8,
    objects: [
      dot('base', 16, CX, CY + 34),
      shape('a1', 'arc', 54, 28, CX, CY + 14),
      shape('a2', 'arc', 94, 46, CX, CY - 2),
      shape('a3', 'arc', 134, 64, CX, CY - 18),
    ],
    tracks: (o) => [
      // staggered on, all off, repeat — the classic connecting sweep
      ...['a1', 'a2', 'a3'].map((n, i) =>
        track(
          o[n].id,
          'opacity',
          (i > 0
            ? ([[0, 0.2], [i * 0.3, 0.2]] as KF[])
            : ([[0, 0.2]] as KF[])
          ).concat([[i * 0.3 + 0.12, 1], [1.4, 1], [1.45, 0.2], [1.8, 0.2]] as KF[]),
          'linear',
        ),
      ),
      track(o.base.id, 'scale.x', [[0, 1], [0.1, 1.35], [0.3, 1], [1.8, 1]]),
      track(o.base.id, 'scale.y', [[0, 1], [0.1, 1.35], [0.3, 1], [1.8, 1]]),
    ],
  });
}
