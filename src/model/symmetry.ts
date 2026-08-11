import { LarkObject, PathPoint } from './schema';

const PAIR_RULES: [RegExp, string][] = [
  [/_l$/, '_r'],
  [/_r$/, '_l'],
  [/_left$/i, '_right'],
  [/_right$/i, '_left'],
  [/^l_/, 'r_'],
  [/^r_/, 'l_'],
];

/** eye_l ↔ eye_r, brow_left ↔ brow_right, l_ear ↔ r_ear */
export function mirrorNameOf(name: string): string | null {
  for (const [re, replacement] of PAIR_RULES) {
    if (re.test(name)) return name.replace(re, replacement);
  }
  return null;
}

export function findMirror(objects: LarkObject[], obj: LarkObject): LarkObject | undefined {
  const target = mirrorNameOf(obj.name);
  if (!target) return undefined;
  return objects.find((o) => o.id !== obj.id && o.name === target);
}

/** Mirror a path across its own local x axis, swapping in/out handles. */
export function mirrorPath(path: PathPoint[]): PathPoint[] {
  return path.map((p) => ({
    ...p,
    x: 1 - p.x,
    ix: p.ox != null ? 1 - p.ox : undefined,
    iy: p.oy,
    ox: p.ix != null ? 1 - p.ix : undefined,
    oy: p.iy,
  }));
}

/**
 * Copy one property from src onto its mirror twin, flipping whatever is
 * direction-dependent. Frame changes recompute the whole frame because x
 * depends on w. Returns the animatable props that actually changed, so the
 * caller can write matching keyframes.
 */
export function applyMirror(src: LarkObject, dst: LarkObject, prop: string, canvasW: number): string[] {
  const s = src.props;
  const d = dst.props;

  if (prop.startsWith('frame.')) {
    d.frame = {
      x: canvasW - (s.frame.x + s.frame.w),
      y: s.frame.y,
      w: s.frame.w,
      h: s.frame.h,
    };
    return ['frame.x', 'frame.y', 'frame.w', 'frame.h'];
  }

  switch (prop) {
    case 'translation.x':
      d.translation.x = -s.translation.x;
      return ['translation.x'];
    case 'translation.y':
      d.translation.y = s.translation.y;
      return ['translation.y'];
    case 'rotation.angle':
      d.rotation.angle = -s.rotation.angle;
      return ['rotation.angle'];
    case 'rotation.anchorX':
      d.rotation.anchorX = 1 - s.rotation.anchorX;
      return [];
    case 'rotation.anchorY':
      d.rotation.anchorY = s.rotation.anchorY;
      return [];
    case 'transform3D.angle':
      d.transform3D.angle = -s.transform3D.angle;
      return ['transform3D.angle'];
    case 'transform3D.pivotX':
      d.transform3D.pivotX = -s.transform3D.pivotX;
      return ['transform3D.pivotX'];
    case 'transform3D.pivotY':
      d.transform3D.pivotY = s.transform3D.pivotY;
      return ['transform3D.pivotY'];
    case 'scale.x':
      d.scale.x = s.scale.x;
      return ['scale.x'];
    case 'scale.y':
      d.scale.y = s.scale.y;
      return ['scale.y'];
    case 'opacity':
      d.opacity = s.opacity;
      return ['opacity'];
    case 'color':
      d.color = s.color;
      return ['color'];
    case 'lookWeight':
      d.lookWeight = s.lookWeight;
      return [];
    case 'path':
      if (src.path?.length) {
        dst.type = 'path';
        dst.path = mirrorPath(src.path);
        return ['path'];
      }
      return [];
    default:
      return [];
  }
}
