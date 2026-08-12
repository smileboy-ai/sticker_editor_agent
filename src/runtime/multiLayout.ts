import { LarkObject } from '../model/schema';
import { getObjectCenter, getScaledBounds, setObjectCenter } from './render';

export type MultiAlignOp =
  | 'align-left'
  | 'align-right'
  | 'align-top'
  | 'align-bottom'
  | 'align-center-h'
  | 'align-center-v'
  | 'distribute-h'
  | 'distribute-v';

/** 对多个物体做对齐 / 等距分布（就地修改 props.frame） */
export function applyMultiLayout(objects: LarkObject[], op: MultiAlignOp) {
  if (objects.length < 2) return;

  if (op === 'distribute-h' || op === 'distribute-v') {
    const items = objects.map((o) => ({ o, c: getObjectCenter(o) }));
    if (op === 'distribute-h') {
      items.sort((a, b) => a.c.x - b.c.x);
      const first = items[0].c.x;
      const last = items[items.length - 1].c.x;
      const step = (last - first) / (items.length - 1);
      items.forEach((it, i) => setObjectCenter(it.o, first + step * i, it.c.y));
    } else {
      items.sort((a, b) => a.c.y - b.c.y);
      const first = items[0].c.y;
      const last = items[items.length - 1].c.y;
      const step = (last - first) / (items.length - 1);
      items.forEach((it, i) => setObjectCenter(it.o, it.c.x, first + step * i));
    }
    return;
  }

  const boxes = objects.map((o) => ({ o, b: getScaledBounds(o), c: getObjectCenter(o) }));
  const minX = Math.min(...boxes.map((x) => x.b.x));
  const maxR = Math.max(...boxes.map((x) => x.b.x + x.b.w));
  const minY = Math.min(...boxes.map((x) => x.b.y));
  const maxB = Math.max(...boxes.map((x) => x.b.y + x.b.h));
  const midX = (minX + maxR) / 2;
  const midY = (minY + maxB) / 2;

  for (const { o, b, c } of boxes) {
    if (op === 'align-left') setObjectCenter(o, c.x + (minX - b.x), c.y);
    else if (op === 'align-right') setObjectCenter(o, c.x + (maxR - (b.x + b.w)), c.y);
    else if (op === 'align-top') setObjectCenter(o, c.x, c.y + (minY - b.y));
    else if (op === 'align-bottom') setObjectCenter(o, c.x, c.y + (maxB - (b.y + b.h)));
    else if (op === 'align-center-h') setObjectCenter(o, midX, c.y);
    else if (op === 'align-center-v') setObjectCenter(o, c.x, midY);
  }
}
