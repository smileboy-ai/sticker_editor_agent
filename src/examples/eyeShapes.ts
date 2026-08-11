import { PathPoint } from '../model/schema';
import { autoSmoothPath, makeCornerPoint } from '../runtime/pathEdit';

/**
 * Eye shapes in object-local 0..1 space. All are closed paths built from the
 * same 8 anchors so morphing between any two reads as a smooth deformation
 * rather than points sliding around.
 */
function ring(pts: [number, number][]): PathPoint[] {
  return autoSmoothPath(pts.map(([x, y]) => ({ x, y })));
}

/** 饱满圆眼：上半略宽、下缘收窄，比正椭圆更有精神 */
export const eyeRound = (): PathPoint[] =>
  ring([
    [0.5, 0.02],
    [0.82, 0.1],
    [0.99, 0.4],
    [0.9, 0.78],
    [0.5, 0.99],
    [0.1, 0.78],
    [0.01, 0.4],
    [0.18, 0.1],
  ]);

/** 竖长大眼：惊讶 / 期待时用，上下拉长 */
export const eyeWide = (): PathPoint[] =>
  ring([
    [0.5, 0.0],
    [0.86, 0.06],
    [1.0, 0.36],
    [0.92, 0.76],
    [0.5, 1.0],
    [0.08, 0.76],
    [0.0, 0.36],
    [0.14, 0.06],
  ]);

/** 笑眼 ^^：上缘高高拱起，下缘也向上弯 */
export const eyeHappy = (): PathPoint[] =>
  ring([
    [0.5, 0.12],
    [0.76, 0.2],
    [0.98, 0.5],
    [0.78, 0.52],
    [0.5, 0.4],
    [0.22, 0.52],
    [0.02, 0.5],
    [0.24, 0.2],
  ]);

/** 眯眼：扁而长，两端微微上翘 */
export const eyeSquint = (): PathPoint[] =>
  ring([
    [0.5, 0.34],
    [0.76, 0.36],
    [0.98, 0.44],
    [0.76, 0.6],
    [0.5, 0.64],
    [0.24, 0.6],
    [0.02, 0.44],
    [0.24, 0.36],
  ]);

/** 闭眼：一条向下弯的细缝 */
export const eyeClosed = (): PathPoint[] =>
  ring([
    [0.5, 0.44],
    [0.76, 0.45],
    [0.98, 0.48],
    [0.76, 0.56],
    [0.5, 0.58],
    [0.24, 0.56],
    [0.02, 0.48],
    [0.24, 0.45],
  ]);

/** 难过：上缘内高外低下压，眼形下垂 */
export const eyeSad = (): PathPoint[] =>
  ring([
    [0.5, 0.26],
    [0.8, 0.36],
    [0.98, 0.56],
    [0.88, 0.84],
    [0.5, 0.98],
    [0.14, 0.86],
    [0.04, 0.62],
    [0.2, 0.34],
  ]);

/** 生气：上缘斜压（内侧低），下缘平 */
export const eyeAngry = (): PathPoint[] =>
  ring([
    [0.56, 0.22],
    [0.84, 0.34],
    [0.98, 0.5],
    [0.88, 0.74],
    [0.5, 0.86],
    [0.14, 0.72],
    [0.02, 0.52],
    [0.22, 0.36],
  ]);

/** 星星眼：可爱系的招牌，尖角保留 */
export function eyeSparkle(): PathPoint[] {
  const pts: PathPoint[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? 0.5 : 0.21;
    pts.push({ x: 0.5 + Math.cos(a) * r, y: 0.5 + Math.sin(a) * r });
  }
  let out = pts;
  // keep the outer tips sharp, round the inner valleys
  for (let i = 0; i < out.length; i += 2) out = makeCornerPoint(out, i);
  return out;
}

/** 爱心眼 */
export const eyeHeart = (): PathPoint[] =>
  ring([
    [0.5, 0.24],
    [0.72, 0.04],
    [0.97, 0.26],
    [0.86, 0.6],
    [0.5, 0.97],
    [0.14, 0.6],
    [0.03, 0.26],
    [0.28, 0.04],
  ]);

/** 歪一点的圆眼：用于让左右眼不完全一致，避免机械感 */
export const eyeWobble = (): PathPoint[] =>
  ring([
    [0.52, 0.03],
    [0.86, 0.14],
    [0.98, 0.46],
    [0.86, 0.8],
    [0.48, 0.98],
    [0.12, 0.8],
    [0.02, 0.44],
    [0.16, 0.12],
  ]);

/** 上翻白眼：瞳孔藏起来后的眼形，下缘拱起 */
export const eyeUp = (): PathPoint[] =>
  ring([
    [0.5, 0.06],
    [0.84, 0.16],
    [0.98, 0.42],
    [0.78, 0.5],
    [0.5, 0.44],
    [0.22, 0.5],
    [0.02, 0.42],
    [0.16, 0.16],
  ]);
