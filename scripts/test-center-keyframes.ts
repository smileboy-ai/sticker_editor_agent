/**
 * 关键帧回归：模拟「t0 种中心Y → t1 再改Y」不应覆盖第一帧。
 * 运行：npx --yes tsx scripts/test-center-keyframes.ts
 */
import { defaultProps, uid, LarkState } from '../src/model/schema';
import { createEmptyScene } from '../src/examples/scenes';
import { addKeyframeAt, applyTracks } from '../src/runtime/engine';
import { getObjectCenter, setObjectCenter, fromDisplayCoords } from '../src/runtime/render';

function plantCenterY(
  state: LarkState,
  objectId: string,
  playhead: number,
  dispY: number,
  canvasH: number,
) {
  let next = JSON.parse(JSON.stringify(state)) as LarkState;
  const o = next.objects.find((x) => x.id === objectId)!;
  const trackProp = 'frame.y' as const;
  const live = applyTracks(o, next.tracks, playhead);
  const visual = getObjectCenter(live);
  const canvas = fromDisplayCoords(visual.x, dispY, canvasH);
  const edited = JSON.parse(JSON.stringify(live));
  setObjectCenter(edited, canvas.x, canvas.y);
  o.props.frame.y = edited.props.frame.y;
  const hasTrack = next.tracks.some((tr) => tr.objectId === objectId && tr.prop === trackProp);
  // 有轨道时只写播放头的绝对关键帧，避免把已有帧一起改掉
  if (hasTrack) {
    next = addKeyframeAt(next, objectId, trackProp, playhead, edited.props.frame.y);
  } else {
    setObjectCenter(o, canvas.x, canvas.y);
  }
  return next;
}

const scene = createEmptyScene();
const st = scene.states[0];
const id = uid('obj');
const canvasH = scene.canvas.h;
const findObj = (s: LarkState) => s.objects.find((o) => o.id === id)!;
st.objects.push({
  id,
  name: 'test',
  type: 'ellipse',
  props: defaultProps({
    frame: { x: scene.canvas.w / 2 - 25, y: scene.canvas.h / 2 - 25, w: 50, h: 50 },
  }),
});

// 1) t=0 改 Y=10 后手动打点
let s = plantCenterY(st, id, 0, 10, canvasH);
s = addKeyframeAt(s, id, 'frame.y', 0, findObj(s).props.frame.y);
const v0 = Number(s.tracks.find((t) => t.prop === 'frame.y')!.keyframes[0].value);

// 2) t=1 再改 Y=50（已有轨道：只写播放头）
s = plantCenterY(s, id, 1, 50, canvasH);
const track = s.tracks.find((t) => t.prop === 'frame.y')!;
const kfs = [...track.keyframes].sort((a, b) => a.t - b.t);
console.log(
  'keyframes',
  kfs.map((k) => ({ t: k.t, value: k.value })),
);

if (kfs.length < 2) {
  console.error('FAIL: expected 2 keyframes, got', kfs.length);
  process.exit(1);
}
if (Number(kfs[0].value) === Number(kfs[1].value)) {
  console.error('FAIL: keyframe values collapsed', kfs[0].value, kfs[1].value);
  process.exit(1);
}
if (Number(kfs[0].value) !== v0) {
  console.error('FAIL: first keyframe mutated', v0, '->', kfs[0].value);
  process.exit(1);
}

const yAt0 = getObjectCenter(applyTracks(findObj(s), s.tracks, 0)).y;
const yAt1 = getObjectCenter(applyTracks(findObj(s), s.tracks, 1)).y;
if (Math.abs(yAt0 - yAt1) < 1) {
  console.error('FAIL: no motion between t0 and t1', yAt0, yAt1);
  process.exit(1);
}
console.log('OK: two distinct center-Y keyframes animate', {
  v0: kfs[0].value,
  v1: kfs[1].value,
  yAt0,
  yAt1,
});
