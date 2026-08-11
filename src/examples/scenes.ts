import { Scene, defaultProps, uid } from '../model/schema';
import { blobPath, ellipseToPath, encodePath } from '../runtime/pathMorph';

export function createEmptyScene(): Scene {
  const stateId = uid('state');
  const eyeL = uid('obj');
  const eyeR = uid('obj');
  return {
    version: 1,
    name: '新场景',
    canvas: { w: 240, h: 135 },
    look: { x: 0, y: 0 },
    activeStateId: stateId,
    states: [
      {
        id: stateId,
        name: '默认',
        duration: 1.2,
        transition: { duration: 0.35, curve: 'easeInOut' },
        objects: [
          {
            id: eyeL,
            name: 'eye_l',
            type: 'ellipse',
            props: defaultProps({
              color: '#ffffff',
              frame: { x: 50, y: 40, w: 50, h: 50 },
              lookWeight: 1,
            }),
          },
          {
            id: eyeR,
            name: 'eye_r',
            type: 'ellipse',
            props: defaultProps({
              color: '#ffffff',
              frame: { x: 140, y: 40, w: 50, h: 50 },
              lookWeight: 1,
            }),
          },
        ],
        tracks: [],
      },
    ],
  };
}

/** Blink example: scale.y keyframes on both eyes */
export function createBlinkScene(): Scene {
  const stateId = uid('state');
  const eyeL = uid('obj');
  const eyeR = uid('obj');
  return {
    version: 1,
    name: '眨眼',
    canvas: { w: 240, h: 135 },
    look: { x: 0, y: 0 },
    activeStateId: stateId,
    states: [
      {
        id: stateId,
        name: '眨眼',
        duration: 1.5,
        transition: { duration: 0.3, curve: 'easeInOut' },
        objects: [
          {
            id: eyeL,
            name: 'eye_l',
            type: 'ellipse',
            props: defaultProps({
              color: '#f5f5f5',
              frame: { x: 48, y: 42, w: 52, h: 52 },
              lookWeight: 1,
            }),
          },
          {
            id: eyeR,
            name: 'eye_r',
            type: 'ellipse',
            props: defaultProps({
              color: '#f5f5f5',
              frame: { x: 140, y: 42, w: 52, h: 52 },
              lookWeight: 1,
            }),
          },
        ],
        tracks: [
          {
            objectId: eyeL,
            prop: 'scale.y',
            keyframes: [
              { t: 0, value: 1, curve: 'easeInOut' },
              { t: 0.7, value: 1, curve: 'easeIn' },
              { t: 0.82, value: 0.08, curve: 'easeOut' },
              { t: 0.95, value: 1, curve: 'linear' },
              { t: 1.5, value: 1, curve: 'linear' },
            ],
          },
          {
            objectId: eyeR,
            prop: 'scale.y',
            keyframes: [
              { t: 0, value: 1, curve: 'easeInOut' },
              { t: 0.7, value: 1, curve: 'easeIn' },
              { t: 0.82, value: 0.08, curve: 'easeOut' },
              { t: 0.95, value: 1, curve: 'linear' },
              { t: 1.5, value: 1, curve: 'linear' },
            ],
          },
        ],
      },
    ],
  };
}

/** Happy ? Angry with same-named eyes + brow that appears */
export function createHappyAngryScene(): Scene {
  const happyId = uid('state');
  const angryId = uid('state');
  const eyeL = uid('obj');
  const eyeR = uid('obj');
  const browL = uid('obj');
  const browR = uid('obj');

  const eyeBase = (x: number) =>
    defaultProps({
      color: '#ffffff',
      frame: { x, y: 48, w: 48, h: 48 },
      lookWeight: 1,
    });

  return {
    version: 1,
    name: '开心生气',
    canvas: { w: 240, h: 135 },
    look: { x: 0, y: 0 },
    activeStateId: happyId,
    states: [
      {
        id: happyId,
        name: '开心',
        duration: 1.2,
        transition: { duration: 0.4, curve: 'easeInOut' },
        objects: [
          {
            id: eyeL,
            name: 'eye_l',
            type: 'ellipse',
            props: {
              ...eyeBase(50),
              scale: { x: 1, y: 0.55 },
              rotation: { anchorX: 0.5, anchorY: 0.5, angle: -8 },
            },
          },
          {
            id: eyeR,
            name: 'eye_r',
            type: 'ellipse',
            props: {
              ...eyeBase(142),
              scale: { x: 1, y: 0.55 },
              rotation: { anchorX: 0.5, anchorY: 0.5, angle: 8 },
            },
          },
        ],
        tracks: [
          {
            objectId: eyeL,
            prop: 'scale.y',
            keyframes: [
              { t: 0, value: 0.55, curve: 'easeInOut' },
              { t: 0.6, value: 0.7, curve: 'easeInOut' },
              { t: 1.2, value: 0.55, curve: 'linear' },
            ],
          },
          {
            objectId: eyeR,
            prop: 'scale.y',
            keyframes: [
              { t: 0, value: 0.55, curve: 'easeInOut' },
              { t: 0.6, value: 0.7, curve: 'easeInOut' },
              { t: 1.2, value: 0.55, curve: 'linear' },
            ],
          },
        ],
      },
      {
        id: angryId,
        name: '生气',
        duration: 1.0,
        transition: { duration: 0.35, curve: 'easeInOut' },
        objects: [
          {
            id: uid('obj'),
            name: 'eye_l',
            type: 'ellipse',
            props: {
              ...eyeBase(50),
              scale: { x: 1.05, y: 0.85 },
              color: '#ffe8e8',
            },
          },
          {
            id: uid('obj'),
            name: 'eye_r',
            type: 'ellipse',
            props: {
              ...eyeBase(142),
              scale: { x: 1.05, y: 0.85 },
              color: '#ffe8e8',
            },
          },
          {
            id: browL,
            name: 'brow_l',
            type: 'rect',
            props: defaultProps({
              color: '#ffffff',
              frame: { x: 48, y: 28, w: 52, h: 8 },
              rotation: { anchorX: 0.5, anchorY: 0.5, angle: 18 },
              appear: { type: 'fadeScale', duration: 0.2, curve: 'easeOut' },
              disappear: { type: 'fade', duration: 0.2, curve: 'easeIn' },
            }),
          },
          {
            id: browR,
            name: 'brow_r',
            type: 'rect',
            props: defaultProps({
              color: '#ffffff',
              frame: { x: 140, y: 28, w: 52, h: 8 },
              rotation: { anchorX: 0.5, anchorY: 0.5, angle: -18 },
              appear: { type: 'fadeScale', duration: 0.2, curve: 'easeOut' },
              disappear: { type: 'fade', duration: 0.2, curve: 'easeIn' },
            }),
          },
        ],
        tracks: [
          {
            objectId: browL,
            prop: 'translation.y',
            keyframes: [
              { t: 0, value: 0, curve: 'easeInOut' },
              { t: 0.5, value: 3, curve: 'easeInOut' },
              { t: 1, value: 0, curve: 'linear' },
            ],
          },
          {
            objectId: browR,
            prop: 'translation.y',
            keyframes: [
              { t: 0, value: 0, curve: 'easeInOut' },
              { t: 0.5, value: 3, curve: 'easeInOut' },
              { t: 1, value: 0, curve: 'linear' },
            ],
          },
        ],
      },
    ],
  };
}

/** ????????/???????? */
export function createBouncyBallScene(): Scene {
  const stateId = uid('state');
  const ballId = uid('obj');
  const shadowId = uid('obj');
  const W = 320;
  const H = 200;
  const size = 56;
  const floorY = H - size - 6;
  const ceilY = 10;
  const leftX = 12;
  const rightX = W - size - 12;
  const midX = (leftX + rightX) / 2;

  return {
    version: 1,
    name: '弹力球',
    canvas: { w: W, h: H },
    look: { x: 0, y: 0 },
    activeStateId: stateId,
    states: [
      {
        id: stateId,
        name: '弹跳',
        duration: 2.4,
        transition: { duration: 0.3, curve: 'easeInOut' },
        objects: [
          {
            id: shadowId,
            name: 'shadow',
            type: 'ellipse',
            props: defaultProps({
              color: '#2a2a30',
              opacity: 0.45,
              frame: { x: midX, y: H - 18, w: size, h: 12 },
              lookWeight: 0,
            }),
          },
          {
            id: ballId,
            name: 'ball',
            type: 'ellipse',
            props: defaultProps({
              color: '#ff5a45',
              frame: { x: midX, y: ceilY, w: size, h: size },
              rotation: { anchorX: 0.5, anchorY: 1, angle: 0 },
              lookWeight: 0,
            }),
          },
        ],
        tracks: [
          {
            objectId: ballId,
            prop: 'frame.x',
            keyframes: [
              { t: 0.0, value: midX, curve: 'easeInOut' },
              { t: 0.55, value: rightX, curve: 'easeOut' },
              { t: 0.7, value: rightX, curve: 'easeIn' },
              { t: 1.2, value: leftX, curve: 'easeOut' },
              { t: 1.35, value: leftX, curve: 'easeIn' },
              { t: 1.9, value: rightX, curve: 'easeOut' },
              { t: 2.05, value: rightX, curve: 'easeIn' },
              { t: 2.4, value: midX, curve: 'easeInOut' },
            ],
          },
          {
            objectId: ballId,
            prop: 'frame.y',
            keyframes: [
              { t: 0.0, value: ceilY + 20, curve: 'easeIn' },
              { t: 0.35, value: floorY, curve: 'easeOut' },
              { t: 0.48, value: floorY, curve: 'easeIn' },
              { t: 0.85, value: ceilY, curve: 'easeOut' },
              { t: 1.15, value: floorY, curve: 'easeIn' },
              { t: 1.28, value: floorY, curve: 'easeIn' },
              { t: 1.65, value: ceilY + 8, curve: 'easeOut' },
              { t: 1.95, value: floorY, curve: 'easeIn' },
              { t: 2.08, value: floorY, curve: 'easeIn' },
              { t: 2.4, value: ceilY + 20, curve: 'easeOut' },
            ],
          },
          {
            objectId: ballId,
            prop: 'scale.x',
            keyframes: [
              { t: 0.0, value: 0.95, curve: 'easeInOut' },
              { t: 0.32, value: 0.92, curve: 'easeIn' },
              { t: 0.35, value: 1.35, curve: 'easeOut' },
              { t: 0.48, value: 1.2, curve: 'easeIn' },
              { t: 0.55, value: 0.55, curve: 'easeOut' },
              { t: 0.7, value: 0.7, curve: 'easeIn' },
              { t: 0.85, value: 0.9, curve: 'easeOut' },
              { t: 1.12, value: 0.92, curve: 'easeIn' },
              { t: 1.15, value: 1.38, curve: 'easeOut' },
              { t: 1.2, value: 0.55, curve: 'easeOut' },
              { t: 1.35, value: 0.75, curve: 'easeIn' },
              { t: 1.65, value: 0.88, curve: 'easeOut' },
              { t: 1.92, value: 0.95, curve: 'easeIn' },
              { t: 1.95, value: 1.4, curve: 'easeOut' },
              { t: 2.05, value: 0.6, curve: 'easeOut' },
              { t: 2.2, value: 0.95, curve: 'easeInOut' },
              { t: 2.4, value: 0.95, curve: 'linear' },
            ],
          },
          {
            objectId: ballId,
            prop: 'scale.y',
            keyframes: [
              { t: 0.0, value: 1.05, curve: 'easeInOut' },
              { t: 0.32, value: 1.15, curve: 'easeIn' },
              { t: 0.35, value: 0.45, curve: 'easeOut' },
              { t: 0.48, value: 0.7, curve: 'easeIn' },
              { t: 0.55, value: 1.35, curve: 'easeOut' },
              { t: 0.7, value: 1.15, curve: 'easeIn' },
              { t: 0.85, value: 1.1, curve: 'easeOut' },
              { t: 1.12, value: 1.18, curve: 'easeIn' },
              { t: 1.15, value: 0.42, curve: 'easeOut' },
              { t: 1.2, value: 1.38, curve: 'easeOut' },
              { t: 1.35, value: 1.1, curve: 'easeIn' },
              { t: 1.65, value: 1.12, curve: 'easeOut' },
              { t: 1.92, value: 1.2, curve: 'easeIn' },
              { t: 1.95, value: 0.4, curve: 'easeOut' },
              { t: 2.05, value: 1.32, curve: 'easeOut' },
              { t: 2.2, value: 1.05, curve: 'easeInOut' },
              { t: 2.4, value: 1.05, curve: 'linear' },
            ],
          },
          {
            objectId: shadowId,
            prop: 'frame.x',
            keyframes: [
              { t: 0.0, value: midX, curve: 'easeInOut' },
              { t: 0.55, value: rightX, curve: 'easeOut' },
              { t: 0.7, value: rightX, curve: 'easeIn' },
              { t: 1.2, value: leftX, curve: 'easeOut' },
              { t: 1.35, value: leftX, curve: 'easeIn' },
              { t: 1.9, value: rightX, curve: 'easeOut' },
              { t: 2.05, value: rightX, curve: 'easeIn' },
              { t: 2.4, value: midX, curve: 'easeInOut' },
            ],
          },
          {
            objectId: shadowId,
            prop: 'scale.x',
            keyframes: [
              { t: 0.0, value: 0.55, curve: 'easeInOut' },
              { t: 0.35, value: 1.2, curve: 'easeOut' },
              { t: 0.85, value: 0.45, curve: 'easeInOut' },
              { t: 1.15, value: 1.25, curve: 'easeOut' },
              { t: 1.65, value: 0.5, curve: 'easeInOut' },
              { t: 1.95, value: 1.3, curve: 'easeOut' },
              { t: 2.4, value: 0.55, curve: 'linear' },
            ],
          },
          {
            objectId: shadowId,
            prop: 'opacity',
            keyframes: [
              { t: 0.0, value: 0.2, curve: 'easeInOut' },
              { t: 0.35, value: 0.55, curve: 'easeOut' },
              { t: 0.85, value: 0.15, curve: 'easeInOut' },
              { t: 1.15, value: 0.55, curve: 'easeOut' },
              { t: 1.65, value: 0.18, curve: 'easeInOut' },
              { t: 1.95, value: 0.6, curve: 'easeOut' },
              { t: 2.4, value: 0.2, curve: 'linear' },
            ],
          },
        ],
      },
    ],
  };
}

/** ???? GIF??????????/??? */
export function createCartoonBlinkScene(): Scene {
  const stateId = uid('state');
  const eyeL = uid('obj');
  const eyeR = uid('obj');
  const pupilL = uid('obj');
  const pupilR = uid('obj');

  const W = 240;
  const H = 135;
  const eyeW = 78;
  const eyeH = 52;
  const gap = 18;
  const leftX = (W - (eyeW * 2 + gap)) / 2;
  const rightX = leftX + eyeW + gap;
  const eyeY = (H - eyeH) / 2 - 2;
  const pupilSize = 16;
  const pupilOffsetX = 8;

  const almondPath = [
    { x: 0.02, y: 0.52 },
    { x: 0.5, y: 0.06, cx: 0.18, cy: 0.12 },
    { x: 0.98, y: 0.52, cx: 0.82, cy: 0.12 },
    { x: 0.5, y: 0.94, cx: 0.82, cy: 0.88 },
    { x: 0.02, y: 0.52, cx: 0.18, cy: 0.88 },
  ];

  const blinkScaleY = [
    { t: 0.0, value: 1, curve: 'linear' as const },
    { t: 1.05, value: 1, curve: 'easeIn' as const },
    { t: 1.14, value: 0.08, curve: 'easeOut' as const },
    { t: 1.22, value: 1.08, curve: 'easeOut' as const },
    { t: 1.32, value: 1, curve: 'linear' as const },
    { t: 2.0, value: 1, curve: 'linear' as const },
  ];
  const blinkScaleX = [
    { t: 0.0, value: 1, curve: 'linear' as const },
    { t: 1.05, value: 1, curve: 'easeIn' as const },
    { t: 1.14, value: 1.18, curve: 'easeOut' as const },
    { t: 1.22, value: 0.96, curve: 'easeOut' as const },
    { t: 1.32, value: 1, curve: 'linear' as const },
    { t: 2.0, value: 1, curve: 'linear' as const },
  ];
  const pupilScaleY = [
    { t: 0.0, value: 1, curve: 'linear' as const },
    { t: 1.05, value: 1, curve: 'easeIn' as const },
    { t: 1.14, value: 0.05, curve: 'easeOut' as const },
    { t: 1.22, value: 1.05, curve: 'easeOut' as const },
    { t: 1.32, value: 1, curve: 'linear' as const },
    { t: 2.0, value: 1, curve: 'linear' as const },
  ];
  const pupilOpacity = [
    { t: 0.0, value: 1, curve: 'linear' as const },
    { t: 1.1, value: 1, curve: 'easeIn' as const },
    { t: 1.14, value: 0, curve: 'linear' as const },
    { t: 1.2, value: 1, curve: 'easeOut' as const },
    { t: 2.0, value: 1, curve: 'linear' as const },
  ];

  return {
    version: 1,
    name: '卡通眨眼',
    canvas: { w: W, h: H },
    look: { x: 0, y: 0 },
    activeStateId: stateId,
    states: [
      {
        id: stateId,
        name: '眨眼',
        duration: 2.0,
        transition: { duration: 0.3, curve: 'easeInOut' },
        objects: [
          {
            id: eyeL,
            name: 'eye_l',
            type: 'path',
            path: almondPath,
            props: defaultProps({
              color: '#ffffff',
              frame: { x: leftX, y: eyeY, w: eyeW, h: eyeH },
              rotation: { anchorX: 0.5, anchorY: 0.5, angle: 0 },
              lookWeight: 0.35,
            }),
          },
          {
            id: eyeR,
            name: 'eye_r',
            type: 'path',
            path: almondPath,
            props: defaultProps({
              color: '#ffffff',
              frame: { x: rightX, y: eyeY, w: eyeW, h: eyeH },
              rotation: { anchorX: 0.5, anchorY: 0.5, angle: 0 },
              lookWeight: 0.35,
            }),
          },
          {
            id: pupilL,
            name: 'pupil_l',
            type: 'ellipse',
            props: defaultProps({
              color: '#3a3a42',
              frame: {
                x: leftX + eyeW / 2 - pupilSize / 2 + pupilOffsetX,
                y: eyeY + eyeH / 2 - pupilSize / 2 + 2,
                w: pupilSize,
                h: pupilSize,
              },
              rotation: { anchorX: 0.5, anchorY: 0.5, angle: 0 },
              lookWeight: 1,
            }),
          },
          {
            id: pupilR,
            name: 'pupil_r',
            type: 'ellipse',
            props: defaultProps({
              color: '#3a3a42',
              frame: {
                x: rightX + eyeW / 2 - pupilSize / 2 - pupilOffsetX,
                y: eyeY + eyeH / 2 - pupilSize / 2 + 2,
                w: pupilSize,
                h: pupilSize,
              },
              rotation: { anchorX: 0.5, anchorY: 0.5, angle: 0 },
              lookWeight: 1,
            }),
          },
        ],
        tracks: [
          { objectId: eyeL, prop: 'scale.y', keyframes: blinkScaleY.map((k) => ({ ...k })) },
          { objectId: eyeR, prop: 'scale.y', keyframes: blinkScaleY.map((k) => ({ ...k })) },
          { objectId: eyeL, prop: 'scale.x', keyframes: blinkScaleX.map((k) => ({ ...k })) },
          { objectId: eyeR, prop: 'scale.x', keyframes: blinkScaleX.map((k) => ({ ...k })) },
          { objectId: pupilL, prop: 'scale.y', keyframes: pupilScaleY.map((k) => ({ ...k })) },
          { objectId: pupilR, prop: 'scale.y', keyframes: pupilScaleY.map((k) => ({ ...k })) },
          { objectId: pupilL, prop: 'opacity', keyframes: pupilOpacity.map((k) => ({ ...k })) },
          { objectId: pupilR, prop: 'opacity', keyframes: pupilOpacity.map((k) => ({ ...k })) },
        ],
      },
    ],
  };
}

/** ?? ? ????? ?????? */
export function createShapeMorphScene(): Scene {
  const stateId = uid('state');
  const shapeId = uid('obj');
  const circle = ellipseToPath(16);
  const blob = blobPath(2);
  return {
    version: 1,
    name: '形状形变',
    canvas: { w: 240, h: 135 },
    look: { x: 0, y: 0 },
    activeStateId: stateId,
    states: [
      {
        id: stateId,
        name: '形变',
        duration: 2.4,
        transition: { duration: 0.3, curve: 'easeInOut' },
        objects: [
          {
            id: shapeId,
            name: 'blob',
            type: 'path',
            path: circle,
            props: defaultProps({
              color: '#7ec8ff',
              frame: { x: 70, y: 28, w: 100, h: 80 },
              rotation: { anchorX: 0.5, anchorY: 0.5, angle: 0 },
            }),
          },
        ],
        tracks: [
          {
            objectId: shapeId,
            prop: 'path',
            keyframes: [
              { t: 0.0, value: encodePath(circle), curve: 'easeInOut' },
              { t: 1.0, value: encodePath(blob), curve: 'easeInOut' },
              { t: 2.0, value: encodePath(circle), curve: 'easeInOut' },
              { t: 2.4, value: encodePath(circle), curve: 'linear' },
            ],
          },
          {
            objectId: shapeId,
            prop: 'rotation.angle',
            keyframes: [
              { t: 0, value: 0, curve: 'linear' },
              { t: 2.4, value: 25, curve: 'linear' },
            ],
          },
        ],
      },
    ],
  };
}

/** 卡通流汗：紧张眼神 + 汗珠滴落 */
export function createSweatScene(): Scene {
  const stateId = uid('state');
  const eyeL = uid('obj');
  const eyeR = uid('obj');
  const pupilL = uid('obj');
  const pupilR = uid('obj');
  const sweatA = uid('obj');
  const sweatB = uid('obj');
  const browL = uid('obj');
  const browR = uid('obj');

  const W = 240;
  const H = 135;
  const eyeW = 70;
  const eyeH = 48;
  const gap = 22;
  const leftX = (W - (eyeW * 2 + gap)) / 2;
  const rightX = leftX + eyeW + gap;
  const eyeY = (H - eyeH) / 2 - 4;
  const pupil = 14;

  const dropPath = [
    { x: 0.5, y: 0.02 },
    { x: 0.88, y: 0.38 },
    { x: 0.72, y: 0.78 },
    { x: 0.5, y: 0.98 },
    { x: 0.28, y: 0.78 },
    { x: 0.12, y: 0.38 },
  ];

  return {
    version: 1,
    name: '流汗',
    canvas: { w: W, h: H },
    look: { x: 0.15, y: -0.1 },
    activeStateId: stateId,
    states: [
      {
        id: stateId,
        name: '紧张流汗',
        duration: 2.0,
        transition: { duration: 0.3, curve: 'easeInOut' },
        objects: [
          {
            id: browL,
            name: 'brow_l',
            type: 'rect',
            props: defaultProps({
              color: '#ffffff',
              frame: { x: leftX + 6, y: eyeY - 14, w: 44, h: 6 },
              rotation: { anchorX: 0.5, anchorY: 0.5, angle: 12 },
            }),
          },
          {
            id: browR,
            name: 'brow_r',
            type: 'rect',
            props: defaultProps({
              color: '#ffffff',
              frame: { x: rightX + 20, y: eyeY - 14, w: 44, h: 6 },
              rotation: { anchorX: 0.5, anchorY: 0.5, angle: -12 },
            }),
          },
          {
            id: eyeL,
            name: 'eye_l',
            type: 'ellipse',
            props: defaultProps({
              color: '#ffffff',
              frame: { x: leftX, y: eyeY, w: eyeW, h: eyeH },
              lookWeight: 0.6,
            }),
          },
          {
            id: eyeR,
            name: 'eye_r',
            type: 'ellipse',
            props: defaultProps({
              color: '#ffffff',
              frame: { x: rightX, y: eyeY, w: eyeW, h: eyeH },
              lookWeight: 0.6,
            }),
          },
          {
            id: pupilL,
            name: 'pupil_l',
            type: 'ellipse',
            props: defaultProps({
              color: '#111111',
              frame: {
                x: leftX + eyeW / 2 - pupil / 2 + 6,
                y: eyeY + eyeH / 2 - pupil / 2 + 2,
                w: pupil,
                h: pupil,
              },
              lookWeight: 1.2,
            }),
          },
          {
            id: pupilR,
            name: 'pupil_r',
            type: 'ellipse',
            props: defaultProps({
              color: '#111111',
              frame: {
                x: rightX + eyeW / 2 - pupil / 2 + 6,
                y: eyeY + eyeH / 2 - pupil / 2 + 2,
                w: pupil,
                h: pupil,
              },
              lookWeight: 1.2,
            }),
          },
          {
            id: sweatA,
            name: 'sweat_a',
            type: 'path',
            path: dropPath,
            props: defaultProps({
              color: '#7ec8ff',
              frame: { x: rightX + eyeW - 4, y: eyeY - 8, w: 14, h: 22 },
              opacity: 0,
              rotation: { anchorX: 0.5, anchorY: 0.1, angle: 18 },
            }),
          },
          {
            id: sweatB,
            name: 'sweat_b',
            type: 'path',
            path: dropPath,
            props: defaultProps({
              color: '#a8dcff',
              frame: { x: rightX + eyeW + 10, y: eyeY + 6, w: 10, h: 16 },
              opacity: 0,
              rotation: { anchorX: 0.5, anchorY: 0.1, angle: 28 },
            }),
          },
        ],
        tracks: [
          {
            objectId: browL,
            prop: 'rotation.angle',
            keyframes: [
              { t: 0, value: 10, curve: 'easeInOut' },
              { t: 0.35, value: 16, curve: 'easeInOut' },
              { t: 0.7, value: 11, curve: 'easeInOut' },
              { t: 1.2, value: 18, curve: 'easeInOut' },
              { t: 2.0, value: 10, curve: 'linear' },
            ],
          },
          {
            objectId: browR,
            prop: 'rotation.angle',
            keyframes: [
              { t: 0, value: -10, curve: 'easeInOut' },
              { t: 0.35, value: -16, curve: 'easeInOut' },
              { t: 0.7, value: -11, curve: 'easeInOut' },
              { t: 1.2, value: -18, curve: 'easeInOut' },
              { t: 2.0, value: -10, curve: 'linear' },
            ],
          },
          {
            objectId: eyeL,
            prop: 'scale.y',
            keyframes: [
              { t: 0, value: 1, curve: 'easeInOut' },
              { t: 0.5, value: 0.88, curve: 'easeInOut' },
              { t: 1.0, value: 1.02, curve: 'easeInOut' },
              { t: 1.5, value: 0.9, curve: 'easeInOut' },
              { t: 2.0, value: 1, curve: 'linear' },
            ],
          },
          {
            objectId: eyeR,
            prop: 'scale.y',
            keyframes: [
              { t: 0, value: 1, curve: 'easeInOut' },
              { t: 0.5, value: 0.88, curve: 'easeInOut' },
              { t: 1.0, value: 1.02, curve: 'easeInOut' },
              { t: 1.5, value: 0.9, curve: 'easeInOut' },
              { t: 2.0, value: 1, curve: 'linear' },
            ],
          },
          {
            objectId: pupilL,
            prop: 'translation.x',
            keyframes: [
              { t: 0, value: 0, curve: 'linear' },
              { t: 0.2, value: 3, curve: 'linear' },
              { t: 0.4, value: -2, curve: 'linear' },
              { t: 0.65, value: 4, curve: 'linear' },
              { t: 1.0, value: 1, curve: 'linear' },
              { t: 1.4, value: -3, curve: 'linear' },
              { t: 2.0, value: 0, curve: 'linear' },
            ],
          },
          {
            objectId: pupilR,
            prop: 'translation.x',
            keyframes: [
              { t: 0, value: 0, curve: 'linear' },
              { t: 0.2, value: 3, curve: 'linear' },
              { t: 0.4, value: -2, curve: 'linear' },
              { t: 0.65, value: 4, curve: 'linear' },
              { t: 1.0, value: 1, curve: 'linear' },
              { t: 1.4, value: -3, curve: 'linear' },
              { t: 2.0, value: 0, curve: 'linear' },
            ],
          },
          {
            objectId: sweatA,
            prop: 'opacity',
            keyframes: [
              { t: 0.0, value: 0, curve: 'linear' },
              { t: 0.15, value: 0, curve: 'easeOut' },
              { t: 0.28, value: 1, curve: 'linear' },
              { t: 0.95, value: 1, curve: 'easeIn' },
              { t: 1.15, value: 0, curve: 'linear' },
              { t: 2.0, value: 0, curve: 'linear' },
            ],
          },
          {
            objectId: sweatA,
            prop: 'translation.y',
            keyframes: [
              { t: 0.15, value: 0, curve: 'easeIn' },
              { t: 1.15, value: 42, curve: 'easeIn' },
              { t: 2.0, value: 42, curve: 'linear' },
            ],
          },
          {
            objectId: sweatA,
            prop: 'scale.x',
            keyframes: [
              { t: 0.15, value: 0.6, curve: 'easeOut' },
              { t: 0.35, value: 1.1, curve: 'easeOut' },
              { t: 1.0, value: 0.85, curve: 'easeIn' },
              { t: 1.15, value: 0.4, curve: 'easeIn' },
            ],
          },
          {
            objectId: sweatA,
            prop: 'scale.y',
            keyframes: [
              { t: 0.15, value: 0.5, curve: 'easeOut' },
              { t: 0.35, value: 1.05, curve: 'easeOut' },
              { t: 1.0, value: 1.25, curve: 'easeIn' },
              { t: 1.15, value: 0.6, curve: 'easeIn' },
            ],
          },
          {
            objectId: sweatB,
            prop: 'opacity',
            keyframes: [
              { t: 0.0, value: 0, curve: 'linear' },
              { t: 0.55, value: 0, curve: 'easeOut' },
              { t: 0.7, value: 1, curve: 'linear' },
              { t: 1.45, value: 1, curve: 'easeIn' },
              { t: 1.7, value: 0, curve: 'linear' },
              { t: 2.0, value: 0, curve: 'linear' },
            ],
          },
          {
            objectId: sweatB,
            prop: 'translation.y',
            keyframes: [
              { t: 0.55, value: 0, curve: 'easeIn' },
              { t: 1.7, value: 38, curve: 'easeIn' },
              { t: 2.0, value: 38, curve: 'linear' },
            ],
          },
          {
            objectId: sweatB,
            prop: 'rotation.angle',
            keyframes: [
              { t: 0.55, value: 28, curve: 'easeInOut' },
              { t: 1.7, value: 48, curve: 'easeIn' },
            ],
          },
        ],
      },
    ],
  };
}
