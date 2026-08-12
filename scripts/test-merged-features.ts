/**
 * Smoke test for the features merged from lark-editor: motion paths, corner
 * radius baking, object morph, multi-layout — plus a regression sweep that every
 * bundled example still resolves after the path-interpolation rewrite.
 * 运行：npx --yes tsx scripts/test-merged-features.ts
 */
import { LarkState, defaultProps, uid } from '../src/model/schema';
import { applyTracks, resolveObjects, packLeadingEmptyTime, deleteTrack, addKeyframeAt } from '../src/runtime/engine';
import {
  createMotionPathSegment,
  appendMotionSegment,
  sampleMotionPathAtTime,
  motionSegmentCount,
  deleteMotionSegment,
} from '../src/runtime/motionPath';
import { applyCornerRadiusToObject, isStrokeType, objectPathClosed, lerpPath, shapeToPath } from '../src/runtime/pathMorph';
import { morphObjectToObject } from '../src/runtime/objectMorph';
import { applyMultiLayout } from '../src/runtime/multiLayout';
import { getObjectCenter } from '../src/runtime/render';
import * as scenes from '../src/examples/scenes';
import * as emotions from '../src/examples/emotions';
import * as expressions from '../src/examples/expressions';
import * as cute from '../src/examples/cute';
import * as cuteExtra from '../src/examples/cuteExtra';
import * as minimal from '../src/examples/minimal';

let failures = 0;
function check(name: string, cond: boolean, extra?: unknown) {
  if (cond) {
    console.log(`  ok   ${name}`);
  } else {
    failures++;
    console.error(`  FAIL ${name}`, extra ?? '');
  }
}

function mkObj(name: string, x: number, y: number, w = 40, h = 40) {
  return {
    id: uid('obj'),
    name,
    type: 'ellipse' as const,
    props: defaultProps({ frame: { x, y, w, h } }),
  };
}

console.log('# motion path');
{
  const mp = createMotionPathSegment({ x: 0, y: 0 }, { x: 100, y: 0 }, 0, 1);
  check('single segment counted', motionSegmentCount(mp.points, false) === 1);
  const a = sampleMotionPathAtTime(mp, 0);
  const mid = sampleMotionPathAtTime(mp, 0.5);
  const end = sampleMotionPathAtTime(mp, 1);
  check('t=0 at start', !!a && Math.abs(a.x - 0) < 1e-6, a);
  check('t=0.5 at midpoint', !!mid && Math.abs(mid.x - 50) < 0.5, mid);
  check('t=1 at end', !!end && Math.abs(end.x - 100) < 1e-6, end);
  check('before window clamps to start', sampleMotionPathAtTime(mp, -5)?.x === 0);
  check('after window clamps to end', Math.abs((sampleMotionPathAtTime(mp, 99)?.x ?? -1) - 100) < 1e-6);

  const two = appendMotionSegment(mp, { x: 100, y: 80 }, 1, 2);
  check('append makes 2 segments', motionSegmentCount(two.points, false) === 2);
  check('global window grew to 2s', Math.abs(two.t1 - 2) < 1e-6, two.t1);
  const onSeg2 = sampleMotionPathAtTime(two, 1.5);
  check('second segment interpolates y', !!onSeg2 && onSeg2.y > 20 && onSeg2.y < 60, onSeg2);

  const back = deleteMotionSegment(two, 1);
  check('delete drops back to 1 segment', !!back && motionSegmentCount(back.points, false) === 1);
  check('deleting last segment clears path', deleteMotionSegment(mp, 0) === undefined);

  // engine integration: enabled motion path overrides frame.x/y
  const o = mkObj('m', 0, 0);
  o.motionPath = createMotionPathSegment({ x: 10, y: 10 }, { x: 110, y: 10 }, 0, 1);
  const live0 = applyTracks(o, [], 0);
  const live1 = applyTracks(o, [], 1);
  check('engine applies motion at t=0', Math.abs(getObjectCenter(live0).x - 10) < 1e-6, getObjectCenter(live0));
  check('engine applies motion at t=1', Math.abs(getObjectCenter(live1).x - 110) < 1e-6, getObjectCenter(live1));

  // a disabled path must not move anything
  const off = mkObj('off', 0, 0);
  off.motionPath = { ...createMotionPathSegment({ x: 10, y: 10 }, { x: 110, y: 10 }, 0, 1), enabled: false };
  const base = getObjectCenter(off);
  check('disabled motion path is inert', Math.abs(getObjectCenter(applyTracks(off, [], 1)).x - base.x) < 1e-6);
}

console.log('# corner radius');
{
  const o = { ...mkObj('r', 0, 0, 60, 40), type: 'rect' as const };
  applyCornerRadiusToObject(o, 8);
  check('baked path exists', !!o.path?.length);
  check('sharpPath kept as draft', o.sharpPath?.length === 4, o.sharpPath?.length);
  check('rounding adds arc points', (o.path?.length ?? 0) > 4, o.path?.length);
  check('cornerRadius stored', o.props.cornerRadius === 8);
  const rounded = o.path!.length;
  applyCornerRadiusToObject(o, 0);
  check('radius 0 restores sharp corners', o.path?.length === 4, `${rounded} -> ${o.path?.length}`);
  // clamped to half the short side
  applyCornerRadiusToObject(o, 9999);
  check('huge radius does not explode', (o.path?.length ?? 0) > 4 && o.path!.every((p) => Number.isFinite(p.x)));
}

console.log('# line / stroke types');
{
  check('line is a stroke type', isStrokeType('line'));
  check('zigzag is a stroke type', isStrokeType('zigzag'));
  check('wave stays a filled shape (no regression)', !isStrokeType('wave'));
  check('arc stays a filled shape (no regression)', !isStrokeType('arc'));
  check('line path is open', objectPathClosed({ type: 'line' }) === false);
  check('ellipse path is closed', objectPathClosed({ type: 'ellipse' }) === true);
  check('explicit closed wins', objectPathClosed({ type: 'line', closed: true }) === true);
  for (const t of ['line', 'arrowLine', 'zigzag', 'pentagon', 'parallelogram', 'arrow'] as const) {
    const pts = shapeToPath(t);
    check(`${t} generates finite points`, pts.length >= 2 && pts.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)));
  }
}

console.log('# path interpolation rewrite');
{
  const a = shapeToPath('ellipse');
  const b = shapeToPath('star');
  check('t=0 returns source unchanged', lerpPath(a, b, 0).length === a.length);
  check('t=1 returns target unchanged', lerpPath(a, b, 1).length === b.length);
  const mid = lerpPath(a, b, 0.5);
  check('midpoint is dense and finite', mid.length >= 48 && mid.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)), mid.length);
  check('midpoint stays inside unit-ish box', mid.every((p) => p.x > -0.5 && p.x < 1.5 && p.y > -0.5 && p.y < 1.5));
}

console.log('# object morph');
{
  const from = { ...mkObj('a', 10, 10, 40, 40), type: 'ellipse' as const };
  const to = { ...mkObj('b', 150, 90, 80, 20), type: 'rect' as const };
  const st: LarkState = {
    id: uid('state'),
    name: 's',
    duration: 1,
    transition: { duration: 0.3, curve: 'easeInOut' },
    objects: [from, to],
    tracks: [],
  };
  const beforeCenter = getObjectCenter(from);
  const next = morphObjectToObject(st, from.id, to.id, { t0: 0, t1: 1 });
  const morphed = next.objects.find((o) => o.id === from.id)!;
  check('morph target became a path', morphed.type === 'path' && !!morphed.path?.length);
  check('morph wrote a path track', next.tracks.some((t) => t.prop === 'path' && t.objectId === from.id));
  check('morph wrote size tracks', next.tracks.some((t) => t.prop === 'frame.w'));
  const at0 = getObjectCenter(applyTracks(morphed, next.tracks, 0));
  const at1 = getObjectCenter(applyTracks(morphed, next.tracks, 1));
  check('center stays put at t=0', Math.hypot(at0.x - beforeCenter.x, at0.y - beforeCenter.y) < 1.5, [at0, beforeCenter]);
  check('center stays put at t=1 (does not fly to target)', Math.hypot(at1.x - beforeCenter.x, at1.y - beforeCenter.y) < 1.5, at1);
  check('morph to self is a no-op', morphObjectToObject(st, from.id, from.id, { t0: 0, t1: 1 }) === st);
}

console.log('# multi layout');
{
  const objs = [mkObj('a', 0, 0, 20, 20), mkObj('b', 100, 50, 20, 20), mkObj('c', 200, 10, 20, 20)];
  applyMultiLayout(objs, 'align-top');
  const tops = objs.map((o) => o.props.frame.y);
  check('align-top equalises tops', Math.max(...tops) - Math.min(...tops) < 1e-6, tops);

  const d = [mkObj('a', 0, 0, 20, 20), mkObj('b', 30, 0, 20, 20), mkObj('c', 200, 0, 20, 20)];
  applyMultiLayout(d, 'distribute-h');
  const cx = d.map((o) => getObjectCenter(o).x).sort((p, q) => p - q);
  check('distribute-h equalises gaps', Math.abs((cx[1] - cx[0]) - (cx[2] - cx[1])) < 1e-6, cx);

  const one = [mkObj('a', 5, 5)];
  const before = one[0].props.frame.x;
  applyMultiLayout(one, 'align-left');
  check('single object is untouched', one[0].props.frame.x === before);
}

console.log('# timeline helpers');
{
  let st: LarkState = {
    id: uid('state'),
    name: 's',
    duration: 2,
    transition: { duration: 0.3, curve: 'easeInOut' },
    objects: [mkObj('a', 0, 0)],
    tracks: [],
  };
  const id = st.objects[0].id;
  st = addKeyframeAt(st, id, 'opacity', 0.5, 1);
  st = addKeyframeAt(st, id, 'opacity', 1.5, 0);
  const packed = packLeadingEmptyTime(st);
  const kfs = packed.state.tracks[0].keyframes.map((k) => k.t);
  check('leading gap removed', Math.abs(kfs[0]) < 1e-6, kfs);
  check('spacing preserved', Math.abs(kfs[1] - 1) < 1e-6, kfs);
  check('duration unchanged', packed.state.duration === 2);
  check('nothing deleted when packing pure blank', packed.removed === 0);
  check('deleteTrack clears the track', deleteTrack(st, id, 'opacity').tracks.length === 0);
}

console.log('# every bundled example still resolves');
{
  const mods = { scenes, emotions, expressions, cute, cuteExtra, minimal } as Record<string, Record<string, unknown>>;
  let count = 0;
  for (const [modName, mod] of Object.entries(mods)) {
    for (const [fnName, fn] of Object.entries(mod)) {
      if (typeof fn !== 'function' || !fnName.startsWith('create')) continue;
      count++;
      try {
        const sc = (fn as () => ReturnType<typeof scenes.createEmptyScene>)();
        for (const state of sc.states) {
          // sample across the whole timeline, morph tracks included
          for (let i = 0; i <= 8; i++) {
            const t = (i / 8) * state.duration;
            const res = resolveObjects(state, t, sc.look, null);
            for (const item of res) {
              const p = item.object.props;
              if (!Number.isFinite(p.frame.x) || !Number.isFinite(p.frame.y)) {
                throw new Error(`non-finite frame at t=${t}`);
              }
              for (const pt of item.object.path ?? []) {
                if (!Number.isFinite(pt.x) || !Number.isFinite(pt.y)) {
                  throw new Error(`non-finite path point at t=${t}`);
                }
              }
            }
          }
        }
      } catch (e) {
        failures++;
        console.error(`  FAIL ${modName}.${fnName}:`, e instanceof Error ? e.message : e);
      }
    }
  }
  check(`swept ${count} example scenes`, count > 40, count);
}

if (failures) {
  console.error(`\n${failures} check(s) failed`);
  process.exit(1);
}
console.log('\nall checks passed');
