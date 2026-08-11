import { ObjType } from '../model/schema';
import { SHAPE_PRESETS } from '../runtime/pathMorph';

export const PROP_LABEL: Record<string, string> = {
  opacity: '不透明度',
  'frame.x': '位置X',
  'frame.y': '位置Y',
  'frame.w': '宽度',
  'frame.h': '高度',
  'scale.x': '缩放X',
  'scale.y': '缩放Y',
  'translation.x': '偏移X',
  'translation.y': '偏移Y',
  'rotation.angle': '旋转',
  'transform3D.angle': '3D角',
  'transform3D.pivotX': '3D轴X',
  'transform3D.pivotY': '3D轴Y',
  color: '颜色',
  path: '路径形变',
};

// derived from the shape registry so a new shape needs no edits here
export const TYPE_ICON = Object.fromEntries(SHAPE_PRESETS.map((s) => [s.type, s.icon])) as Record<
  ObjType,
  string
>;

export const TYPE_LABEL = Object.fromEntries(SHAPE_PRESETS.map((s) => [s.type, s.label])) as Record<
  ObjType,
  string
>;
