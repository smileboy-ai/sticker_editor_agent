import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { Crosshair, Grid3x3, Layers2, Magnet, Maximize2, Minus, PenLine, Plus, Route } from 'lucide-react';
import { LarkObject, MotionPath, PathPoint, Scene, Vec2, getActiveState } from '../model/schema';
import { resolveObjects, TransitionState } from '../runtime/engine';
import {
  renderScene,
  hitTest,
  getObjectBounds,
  getObjectCenter,
  getScaledBounds,
} from '../runtime/render';
import { moveAnchor, moveHandle, normalizePath, togglePointSmooth } from '../runtime/pathEdit';
import {
  appendMotionSegment,
  deleteMotionSegment,
  hitTestMotionSegment,
  moveMotionAnchor,
  moveMotionHandle,
  toggleMotionPointSmooth,
  withSyncedSegmentTimings,
} from '../runtime/motionPath';
import { ContextMenu, MenuEntry } from '../ui/Menu';
import { Tip } from '../ui/Tooltip';

interface Props {
  scene: Scene;
  selectedId: string | null;
  playhead: number;
  playing: boolean;
  transition: TransitionState | null;
  onSelect: (id: string | null) => void;
  onLookChange: (look: Vec2) => void;
  onObjectMove: (id: string, frame: { x: number; y: number; w: number; h: number }, shift: boolean) => void;
  onPathChange: (id: string, path: PathPoint[]) => void;
  onCommit: () => void;
  onDragStart?: () => void;
  selectionIds: string[];
  onSelectionChange: (ids: string[]) => void;
  contextMenuItems: MenuEntry[];
  /** 轨迹绘制模式：画布点击加锚点 */
  motionDrawing: boolean;
  onMotionDrawingChange: (on: boolean) => void;
  motionSelectedSeg: number | null;
  onMotionSelectSeg: (i: number | null) => void;
  onMotionPathChange: (mp: MotionPath | undefined) => void;
  /** 设置中心（画布坐标），用于拖动红色中心点 */
  onSetCenterCanvas: (x: number, y: number) => void;
}

type DragMode =
  | 'move'
  | 'resize-br'
  | 'path-point'
  | 'path-in'
  | 'path-out'
  | 'motion-anchor'
  | 'motion-in'
  | 'motion-out'
  | 'center'
  | null;

const MIN_SCALE = 0.25;
/**
 * Cap on the canvas backing store's longest edge. 8192 would allow a
 * 8192x4608x4B = 151 MB surface, which is enough to exhaust GPU memory on
 * modest hardware; 4096 keeps the worst case near 32 MB.
 */
const MAX_CANVAS_PX = 4096;
const ZOOM_STEPS = [0.5, 1, 2, 4, 8, 16, 32];

interface Guides {
  v: number[];
  h: number[];
}

const NO_GUIDES: Guides = { v: [], h: [] };

/**
 * Snap a dragged frame to the grid, canvas edges/center, and other objects'
 * edges/centers. Threshold is in canvas units but constant on screen.
 */
function snapFrame(
  frame: { x: number; y: number; w: number; h: number },
  others: LarkObject[],
  canvas: { w: number; h: number },
  gridSize: number,
  useGrid: boolean,
  threshold: number,
): { frame: typeof frame; guides: Guides } {
  const targetsX: number[] = [0, canvas.w / 2, canvas.w];
  const targetsY: number[] = [0, canvas.h / 2, canvas.h];
  for (const o of others) {
    const b = o.props.frame;
    targetsX.push(b.x, b.x + b.w / 2, b.x + b.w);
    targetsY.push(b.y, b.y + b.h / 2, b.y + b.h);
  }

  const guides: Guides = { v: [], h: [] };

  // each axis offers three anchors: leading edge, center, trailing edge
  const resolve = (pos: number, size: number, targets: number[], gridOn: boolean) => {
    const anchors = [pos, pos + size / 2, pos + size];
    let best: { delta: number; line: number } | null = null;
    for (let i = 0; i < anchors.length; i++) {
      for (const t of targets) {
        const d = t - anchors[i];
        if (Math.abs(d) <= threshold && (!best || Math.abs(d) < Math.abs(best.delta))) {
          best = { delta: d, line: t };
        }
      }
    }
    if (best) return { pos: pos + best.delta, line: best.line };
    if (gridOn && gridSize > 0) {
      const snapped = Math.round(pos / gridSize) * gridSize;
      if (Math.abs(snapped - pos) <= threshold) return { pos: snapped, line: null };
    }
    return { pos, line: null };
  };

  const rx = resolve(frame.x, frame.w, targetsX, useGrid);
  const ry = resolve(frame.y, frame.h, targetsY, useGrid);
  if (rx.line != null) guides.v.push(rx.line);
  if (ry.line != null) guides.h.push(ry.line);

  return { frame: { ...frame, x: rx.pos, y: ry.pos }, guides };
}

export function CanvasView({
  scene,
  selectedId,
  playhead,
  playing,
  transition,
  onSelect,
  onLookChange,
  onObjectMove,
  onPathChange,
  onCommit,
  onDragStart,
  selectionIds,
  onSelectionChange,
  contextMenuItems,
  motionDrawing,
  onMotionDrawingChange,
  motionSelectedSeg,
  onMotionSelectSeg,
  onMotionPathChange,
  onSetCenterCanvas,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ scale: 2, x: 0, y: 0 });
  const [autoFit, setAutoFit] = useState(true);
  const [showGrid, setShowGrid] = useState(false);
  const [gridSize, setGridSize] = useState(8);
  const [snapOn, setSnapOn] = useState(true);
  const [showOnion, setShowOnion] = useState(false);
  const [onionRange, setOnionRange] = useState(2);
  const [guides, setGuides] = useState<Guides>(NO_GUIDES);
  const [pathPointIndex, setPathPointIndex] = useState<number | null>(null);
  const [panning, setPanning] = useState(false);
  const [marquee, setMarquee] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  const marqueeRef = useRef<{ x0: number; y0: number } | null>(null);
  const [showMotionPaths, setShowMotionPaths] = useState(true);
  const [hoverCenter, setHoverCenter] = useState(false);

  const viewRef = useRef(view);
  viewRef.current = view;

  const drag = useRef<{
    mode: DragMode;
    start: Vec2;
    originFrame?: { x: number; y: number; w: number; h: number };
    id?: string;
    pointIndex?: number;
    originPath?: PathPoint[];
    mirror?: boolean;
  } | null>(null);
  const pan = useRef<{ startX: number; startY: number; ox: number; oy: number } | null>(null);

  // divide by dpr too: the backing store is cssSize * dpr, not cssSize
  const maxScale = Math.min(
    32,
    MAX_CANVAS_PX / Math.max(scene.canvas.w, scene.canvas.h) / Math.max(1, window.devicePixelRatio || 1),
  );

  useEffect(() => {
    setPathPointIndex(null);
  }, [selectedId]);

  const fit = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const pad = 40;
    const aw = Math.max(40, stage.clientWidth - pad);
    const ah = Math.max(40, stage.clientHeight - pad);
    const s = Math.min(aw / scene.canvas.w, ah / scene.canvas.h);
    setView({ scale: Math.max(MIN_SCALE, Math.min(maxScale, s)), x: 0, y: 0 });
  }, [scene.canvas.w, scene.canvas.h, maxScale]);

  // refit on resize only while the user hasn't taken manual control
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    if (autoFit) fit();
    const ro = new ResizeObserver(() => {
      if (autoFit) fit();
    });
    ro.observe(stage);
    return () => ro.disconnect();
  }, [autoFit, fit]);

  // refit whenever the canvas size itself changes
  useEffect(() => {
    fit();
    setAutoFit(true);
  }, [scene.canvas.w, scene.canvas.h]);

  const zoomAt = useCallback(
    (clientX: number, clientY: number, factor: number) => {
      const stage = stageRef.current;
      const c = canvasRef.current;
      if (!stage || !c) return;
      const cur = viewRef.current;
      const next = Math.max(MIN_SCALE, Math.min(maxScale, cur.scale * factor));
      if (next === cur.scale) return;

      const rect = c.getBoundingClientRect();
      const u = (clientX - rect.left) / rect.width;
      const v = (clientY - rect.top) / rect.height;
      const nw = scene.canvas.w * next;
      const nh = scene.canvas.h * next;
      const sr = stage.getBoundingClientRect();
      setAutoFit(false);
      setView({
        scale: next,
        x: clientX - u * nw - sr.left - (sr.width - nw) / 2,
        y: clientY - v * nh - sr.top - (sr.height - nh) / 2,
      });
    },
    [scene.canvas.w, scene.canvas.h, maxScale],
  );

  // React's onWheel is passive, so preventDefault needs a native listener
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (e.shiftKey) {
        setAutoFit(false);
        setView((v) => ({ ...v, x: v.x - e.deltaY }));
        return;
      }
      zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0015));
    };
    stage.addEventListener('wheel', onWheel, { passive: false });
    return () => stage.removeEventListener('wheel', onWheel);
  }, [zoomAt]);

  const state = getActiveState(scene)!;
  const resolved = resolveObjects(transition ? transition.to : state, playhead, scene.look, transition);

  // Past frames tint red, future frames green — the standard onion convention.
  const onionLayers = useMemo(() => {
    if (!showOnion || playing || transition) return [];
    const dur = Math.max(0.05, state.duration);
    const step = dur / 24;
    const layers: { objects: typeof resolved; opacity: number }[] = [];
    for (let i = onionRange; i >= 1; i--) {
      const fade = 0.34 / i;
      for (const [offset, tint] of [
        [-i * step, '#f0616d'],
        [i * step, '#4ec98a'],
      ] as const) {
        const t = playhead + offset;
        if (t < 0 || t > dur) continue;
        const objects = resolveObjects(state, t, scene.look, null).map((r) => ({
          ...r,
          object: { ...r.object, props: { ...r.object.props, color: tint } },
        }));
        layers.push({ objects, opacity: fade });
      }
    }
    return layers;
  }, [showOnion, playing, transition, state, playhead, scene.look, onionRange]);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const cssW = scene.canvas.w * view.scale;
    const cssH = scene.canvas.h * view.scale;
    const dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, MAX_CANVAS_PX / Math.max(cssW, cssH)));
    const bw = Math.max(1, Math.round(cssW * dpr));
    const bh = Math.max(1, Math.round(cssH * dpr));
    // Assigning width/height reallocates the backing store even when the value
    // is unchanged. This effect runs every render, so guard it or playback
    // churns hundreds of MB per second and eventually kills the renderer.
    if (c.width !== bw || c.height !== bh) {
      c.width = bw;
      c.height = bh;
    }
    c.style.width = `${cssW}px`;
    c.style.height = `${cssH}px`;

    const ctx = c.getContext('2d')!;
    ctx.setTransform(dpr * view.scale, 0, 0, dpr * view.scale, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    renderScene(ctx, scene.canvas.w, scene.canvas.h, resolved, {
      selectedId: playing ? null : selectedId,
      selectedIds: playing ? undefined : selectionIds,
      selectedPathIndex: playing ? null : pathPointIndex,
      showHandles: !playing,
      background: '#111114',
      grid: showGrid ? { size: gridSize, hairline: 1 / view.scale } : null,
      onion: onionLayers,
      viewScale: view.scale,
      showMotionPaths: showMotionPaths && !playing,
      motionPathEditId: motionDrawing ? selectedId : null,
      motionPathSelectedSeg: motionSelectedSeg,
      showCenterMark: !playing,
      showCoordLabel: hoverCenter,
    });

    if (marquee) {
      const x = Math.min(marquee.x0, marquee.x1);
      const y = Math.min(marquee.y0, marquee.y1);
      const w = Math.abs(marquee.x1 - marquee.x0);
      const h = Math.abs(marquee.y1 - marquee.y0);
      ctx.save();
      ctx.fillStyle = 'rgba(91,124,250,0.14)';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#5b7cfa';
      ctx.lineWidth = 1 / view.scale;
      ctx.setLineDash([4 / view.scale, 3 / view.scale]);
      ctx.strokeRect(x, y, w, h);
      ctx.restore();
    }

    // snap guides sit above everything, at a constant 1px on screen
    if (guides.v.length || guides.h.length) {
      ctx.save();
      ctx.strokeStyle = '#f0616d';
      ctx.lineWidth = 1 / view.scale;
      ctx.beginPath();
      for (const x of guides.v) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, scene.canvas.h);
      }
      for (const y of guides.h) {
        ctx.moveTo(0, y);
        ctx.lineTo(scene.canvas.w, y);
      }
      ctx.stroke();
      ctx.restore();
    }
  });

  const toLocal = useCallback(
    (e: { clientX: number; clientY: number }) => {
      const c = canvasRef.current!;
      const rect = c.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / rect.width) * scene.canvas.w,
        y: ((e.clientY - rect.top) / rect.height) * scene.canvas.h,
      };
    },
    [scene.canvas.w, scene.canvas.h],
  );

  const hitPathEdit = (objId: string, p: Vec2) => {
    const item = resolved.find((r) => r.object.id === objId);
    const obj = item?.object;
    if (!obj || !obj.path?.length) return null;
    const pts = normalizePath(obj.path);
    const b = getScaledBounds(obj, item!.scaleMul);
    const handleThresh = 8 / view.scale;
    const anchorThresh = 5.5 / view.scale;

    const tryHandle = (index: number) => {
      const pt = pts[index];
      if (pt.ox != null && pt.oy != null) {
        const cpx = b.x + pt.ox * b.w;
        const cpy = b.y + pt.oy * b.h;
        if (Math.hypot(p.x - cpx, p.y - cpy) < handleThresh) return { index, kind: 'out' as const };
      }
      if (pt.ix != null && pt.iy != null) {
        const cpx = b.x + pt.ix * b.w;
        const cpy = b.y + pt.iy * b.h;
        if (Math.hypot(p.x - cpx, p.y - cpy) < handleThresh) return { index, kind: 'in' as const };
      }
      return null;
    };

    if (pathPointIndex != null) {
      const h = tryHandle(pathPointIndex);
      if (h) return h;
    }
    for (let i = 0; i < pts.length; i++) {
      if (i === pathPointIndex) continue;
      const h = tryHandle(i);
      if (h) return h;
    }
    for (let i = 0; i < pts.length; i++) {
      const pt = pts[i];
      const px = b.x + pt.x * b.w;
      const py = b.y + pt.y * b.h;
      if (Math.hypot(p.x - px, p.y - py) < anchorThresh) return { index: i, kind: 'point' as const };
    }
    return null;
  };

  /** 当前选中物体在播放头上的运动轨迹（画布坐标） */
  const selectedMotion = (): MotionPath | undefined => {
    if (!selectedId) return undefined;
    return state.objects.find((o) => o.id === selectedId)?.motionPath;
  };

  /** 轨迹锚点 / 手柄命中（画布坐标，不需要 bounds 映射） */
  const hitMotionEdit = (mp: MotionPath, p: Vec2) => {
    const pts = normalizePath(mp.points);
    const handleThresh = 8 / view.scale;
    const anchorThresh = 6 / view.scale;
    for (let i = 0; i < pts.length; i++) {
      const pt = pts[i];
      if (pt.ox != null && pt.oy != null && Math.hypot(p.x - pt.ox, p.y - pt.oy) < handleThresh) {
        return { index: i, kind: 'out' as const };
      }
      if (pt.ix != null && pt.iy != null && Math.hypot(p.x - pt.ix, p.y - pt.iy) < handleThresh) {
        return { index: i, kind: 'in' as const };
      }
    }
    for (let i = 0; i < pts.length; i++) {
      if (Math.hypot(p.x - pts[i].x, p.y - pts[i].y) < anchorThresh) {
        return { index: i, kind: 'anchor' as const };
      }
    }
    return null;
  };

  const nearCenter = (p: Vec2) => {
    if (!selectedId || playing) return false;
    const item = resolved.find((r) => r.object.id === selectedId);
    if (!item) return false;
    const c = getObjectCenter(item.object, item.scaleMul);
    return Math.hypot(p.x - c.x, p.y - c.y) < 7 / view.scale;
  };

  const startPan = (e: React.MouseEvent) => {
    pan.current = { startX: e.clientX, startY: e.clientY, ox: view.x, oy: view.y };
    setPanning(true);
    setAutoFit(false);
  };

  const onPointerDown = (e: React.MouseEvent) => {
    if (e.button === 1) {
      e.preventDefault();
      startPan(e);
      return;
    }
    if (e.button !== 0) return;

    const p = toLocal(e);

    // 轨迹编辑优先：手柄/锚点 > 命中物体 > 空白加点
    if (selectedId && !playing && showMotionPaths) {
      const mp = selectedMotion();
      if (mp?.points.length) {
        const hit = hitMotionEdit(mp, p);
        if (hit) {
          onDragStart?.();
          drag.current = {
            mode: hit.kind === 'anchor' ? 'motion-anchor' : hit.kind === 'in' ? 'motion-in' : 'motion-out',
            start: p,
            id: selectedId,
            pointIndex: hit.index,
            originPath: normalizePath(JSON.parse(JSON.stringify(mp.points))),
            mirror: e.altKey,
          };
          return;
        }
      }
      if (motionDrawing && !hitTest(resolved, p.x, p.y)) {
        // 空白处点击：首段起点用当前中心，其后追加锚点
        const item = resolved.find((r) => r.object.id === selectedId);
        const c = item ? getObjectCenter(item.object, item.scaleMul) : { x: p.x, y: p.y };
        const dur = Math.max(0.2, state.duration || 1);
        if (!mp?.points.length) {
          onMotionPathChange({
            points: [
              { x: c.x, y: c.y },
              { x: p.x, y: p.y },
            ],
            enabled: true,
            t0: 0,
            t1: dur,
            curve: 'linear',
            closed: false,
            segments: [{ t0: 0, t1: dur }],
          });
        } else {
          const last = mp.segments?.[mp.segments.length - 1];
          const t0 = last ? last.t1 : mp.t1;
          onMotionPathChange(appendMotionSegment(mp, p, t0, t0 + Math.max(0.2, dur / 4)));
        }
        return;
      }
    }

    if (nearCenter(p)) {
      onDragStart?.();
      drag.current = { mode: 'center', start: p, id: selectedId ?? undefined };
      return;
    }

    if (selectedId && !playing) {
      const hit = hitPathEdit(selectedId, p);
      if (hit) {
        const src = state.objects.find((o) => o.id === selectedId);
        if (src?.path) {
          setPathPointIndex(hit.index);
          onDragStart?.();
          const mode = hit.kind === 'point' ? 'path-point' : hit.kind === 'in' ? 'path-in' : 'path-out';
          drag.current = {
            mode,
            start: p,
            id: selectedId,
            pointIndex: hit.index,
            originPath: normalizePath(JSON.parse(JSON.stringify(src.path))),
            mirror: e.altKey,
          };
          return;
        }
      }
    }

    const id = hitTest(resolved, p.x, p.y);
    if (id) {
      // clicking an already-selected object keeps the group (so it can be dragged)
      if (!selectionIds.includes(id)) onSelectionChange([id]);
      onSelect(id);
      if (id !== selectedId) setPathPointIndex(null);
      const obj = resolved.find((r) => r.object.id === id)?.object;
      if (!obj) return;
      const b = getObjectBounds(obj);
      const resizeHot = (obj.path?.length ? 8 : 10) / view.scale;
      const nearBr = Math.hypot(p.x - (b.x + b.w), p.y - (b.y + b.h)) < resizeHot;
      onDragStart?.();
      drag.current = {
        mode: nearBr ? 'resize-br' : 'move',
        start: p,
        originFrame: { ...obj.props.frame },
        id,
      };
    } else {
      // empty space starts a marquee; panning is on middle-drag
      onSelect(null);
      onSelectionChange([]);
      setPathPointIndex(null);
      marqueeRef.current = { x0: p.x, y0: p.y };
      setMarquee({ x0: p.x, y0: p.y, x1: p.x, y1: p.y });
    }
  };

  const onPointerMove = (e: React.MouseEvent) => {
    if (pan.current) {
      setView((v) => ({
        ...v,
        x: pan.current!.ox + (e.clientX - pan.current!.startX),
        y: pan.current!.oy + (e.clientY - pan.current!.startY),
      }));
      return;
    }
    if (marqueeRef.current) {
      const p = toLocal(e);
      setMarquee({ ...marqueeRef.current, x1: p.x, y1: p.y });
      return;
    }
    if (!drag.current && !playing) {
      setHoverCenter(nearCenter(toLocal(e)));
    }
    if (!drag.current || !drag.current.id) return;
    const p = toLocal(e);

    if (drag.current.mode === 'center') {
      onSetCenterCanvas(p.x, p.y);
      return;
    }

    if (
      (drag.current.mode === 'motion-anchor' ||
        drag.current.mode === 'motion-in' ||
        drag.current.mode === 'motion-out') &&
      drag.current.originPath &&
      drag.current.pointIndex != null
    ) {
      const mp = selectedMotion();
      if (!mp) return;
      const idx = drag.current.pointIndex;
      const pts =
        drag.current.mode === 'motion-anchor'
          ? moveMotionAnchor(drag.current.originPath, idx, p.x, p.y)
          : moveMotionHandle(
              drag.current.originPath,
              idx,
              drag.current.mode === 'motion-in' ? 'in' : 'out',
              p.x,
              p.y,
              !!(drag.current.mirror || e.altKey),
            );
      onMotionPathChange({ ...mp, points: pts });
      return;
    }

    if (
      (drag.current.mode === 'path-point' ||
        drag.current.mode === 'path-in' ||
        drag.current.mode === 'path-out') &&
      drag.current.originPath &&
      drag.current.pointIndex != null
    ) {
      const live =
        resolved.find((r) => r.object.id === drag.current!.id)?.object ||
        state.objects.find((o) => o.id === drag.current!.id);
      if (!live) return;
      const bb = getScaledBounds(live, { x: 1, y: 1 });
      const nx = (p.x - bb.x) / Math.max(1e-6, bb.w);
      const ny = (p.y - bb.y) / Math.max(1e-6, bb.h);
      const idx = drag.current.pointIndex;
      const next =
        drag.current.mode === 'path-point'
          ? moveAnchor(drag.current.originPath, idx, nx, ny)
          : moveHandle(
              drag.current.originPath,
              idx,
              drag.current.mode === 'path-in' ? 'in' : 'out',
              nx,
              ny,
              !!(drag.current.mirror || e.altKey),
            );
      onPathChange(drag.current.id, next);
      return;
    }

    if (!drag.current.originFrame) return;
    const dx = p.x - drag.current.start.x;
    const dy = p.y - drag.current.start.y;
    const o = drag.current.originFrame;

    if (drag.current.mode === 'move') {
      let frame = { x: o.x + dx, y: o.y + dy, w: o.w, h: o.h };
      if (snapOn && !e.altKey) {
        const others = state.objects.filter((obj) => obj.id !== drag.current!.id);
        const r = snapFrame(frame, others, scene.canvas, gridSize, showGrid, 4 / view.scale);
        frame = r.frame;
        setGuides(r.guides);
      } else if (guides !== NO_GUIDES) {
        setGuides(NO_GUIDES);
      }
      onObjectMove(drag.current.id, frame, e.shiftKey);
    } else if (drag.current.mode === 'resize-br') {
      let w = Math.max(4, o.w + dx);
      let h = Math.max(4, o.h + dy);
      if (e.shiftKey) {
        const s = Math.max(w / o.w, h / o.h);
        w = o.w * s;
        h = o.h * s;
      }
      onObjectMove(drag.current.id, { x: o.x, y: o.y, w, h }, e.shiftKey);
    }
  };

  const onPointerUp = () => {
    if (pan.current) {
      pan.current = null;
      setPanning(false);
    }
    if (marqueeRef.current) {
      const m = marquee;
      marqueeRef.current = null;
      setMarquee(null);
      if (m) {
        const x = Math.min(m.x0, m.x1);
        const y = Math.min(m.y0, m.y1);
        const w = Math.abs(m.x1 - m.x0);
        const h = Math.abs(m.y1 - m.y0);
        // a click (not a drag) shouldn't select anything
        if (w > 1.5 || h > 1.5) {
          const hits = resolved
            .filter((r) => {
              const b = getObjectBounds(r.object);
              return b.x < x + w && b.x + b.w > x && b.y < y + h && b.y + b.h > y;
            })
            .map((r) => r.object.id);
          onSelectionChange(hits);
          onSelect(hits[0] ?? null);
        }
      }
    }
    if (drag.current) {
      onCommit();
      drag.current = null;
      setGuides(NO_GUIDES);
    }
  };

  const onDoubleClick = (e: React.MouseEvent) => {
    if (!selectedId || playing) return;
    const p = toLocal(e);

    // 轨迹锚点双击：切换平滑 / 直角
    if (showMotionPaths) {
      const mp = selectedMotion();
      if (mp?.points.length) {
        const mh = hitMotionEdit(mp, p);
        if (mh?.kind === 'anchor') {
          onDragStart?.();
          onMotionPathChange({
            ...mp,
            points: toggleMotionPointSmooth(mp.points, mh.index, !!mp.closed),
          });
          onCommit();
          return;
        }
      }
    }

    const hit = hitPathEdit(selectedId, p);
    if (!hit || hit.kind !== 'point') return;
    const src = state.objects.find((o) => o.id === selectedId);
    if (!src?.path) return;
    onDragStart?.();
    setPathPointIndex(hit.index);
    onPathChange(selectedId, togglePointSmooth(src.path, hit.index));
    onCommit();
  };

  const lookPad = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    onLookChange({ x: Math.max(-1, Math.min(1, nx)), y: Math.max(-1, Math.min(1, ny)) });
  };

  const stepZoom = (dir: 1 | -1) => {
    const stage = stageRef.current;
    if (!stage) return;
    const cur = view.scale;
    const next =
      dir > 0
        ? ZOOM_STEPS.find((s) => s > cur * 1.001) ?? Math.min(maxScale, cur * 2)
        : [...ZOOM_STEPS].reverse().find((s) => s < cur * 0.999) ?? Math.max(MIN_SCALE, cur / 2);
    const r = stage.getBoundingClientRect();
    zoomAt(r.left + r.width / 2, r.top + r.height / 2, next / cur);
  };

  return (
    <div className="canvas-panel">
      <div className="canvas-toolbar">
        <div className="zoom-group">
          <Tip content="缩小" side="bottom">
            <button type="button" className="ghost icon-btn" onClick={() => stepZoom(-1)}>
              <Minus size={14} />
            </button>
          </Tip>
          <Tip content="点击适应窗口 · 滚轮缩放 · 中键拖拽平移 · 空白处拖拽框选" side="bottom">
            <button
              type="button"
              className={`zoom-readout${autoFit ? ' is-fit' : ''}`}
              onClick={() => {
                setAutoFit(true);
                fit();
              }}
            >
              {Math.round(view.scale * 100)}%
            </button>
          </Tip>
          <Tip content="放大" side="bottom">
            <button type="button" className="ghost icon-btn" onClick={() => stepZoom(1)}>
              <Plus size={14} />
            </button>
          </Tip>
          <Tip content="适应窗口" side="bottom">
            <button
              type="button"
              className="ghost icon-btn"
              onClick={() => {
                setAutoFit(true);
                fit();
              }}
            >
              <Maximize2 size={13} />
            </button>
          </Tip>
        </div>

        <div className="sep" />

        <Tip content="显示像素网格（同时作为吸附目标）" side="bottom">
          <button
            type="button"
            className={`toggle-chip${showGrid ? ' on' : ''}`}
            onClick={() => setShowGrid((v) => !v)}
          >
            <Grid3x3 size={12} />
            网格
          </button>
        </Tip>
        {showGrid && (
          <select
            className="grid-size"
            value={gridSize}
            onChange={(e) => setGridSize(Number(e.target.value))}
            title="网格间距"
          >
            {[4, 8, 16, 32].map((n) => (
              <option key={n} value={n}>
                {n}px
              </option>
            ))}
          </select>
        )}
        <Tip content="拖动时吸附到网格、画布中心与其他物体边缘（按住 Alt 临时关闭）" side="bottom">
          <button
            type="button"
            className={`toggle-chip${snapOn ? ' on' : ''}`}
            onClick={() => setSnapOn((v) => !v)}
          >
            <Magnet size={12} />
            吸附
          </button>
        </Tip>

        <div className="sep" />

        <Tip content="显示 / 隐藏中心运动轨迹线（导出 GIF 始终不含轨迹）" side="bottom">
          <button
            type="button"
            className={`toggle-chip${showMotionPaths ? ' on' : ''}`}
            onClick={() => setShowMotionPaths((v) => !v)}
          >
            <Route size={12} />
            轨迹
          </button>
        </Tip>
        <Tip
          content="画运动轨迹：选中物体后点此，在画布空白处点击加点 · 拖锚点/绿圆调弯曲 · 右键段可删除"
          side="bottom"
        >
          <button
            type="button"
            className={`toggle-chip${motionDrawing ? ' on' : ''}`}
            disabled={!selectedId}
            onClick={() => {
              if (!showMotionPaths) setShowMotionPaths(true);
              onMotionDrawingChange(!motionDrawing);
            }}
          >
            <PenLine size={12} />
            {motionDrawing ? '完成轨迹' : '画轨迹'}
          </button>
        </Tip>

        <div className="sep" />

        <Tip content="洋葱皮：叠显前后帧（红=之前，绿=之后）。播放时自动隐藏" side="bottom">
          <button
            type="button"
            className={`toggle-chip${showOnion ? ' on' : ''}`}
            onClick={() => setShowOnion((v) => !v)}
          >
            <Layers2 size={12} />
            洋葱皮
          </button>
        </Tip>
        {showOnion && (
          <select
            className="grid-size"
            value={onionRange}
            onChange={(e) => setOnionRange(Number(e.target.value))}
            title="前后各显示几层"
          >
            {[1, 2, 3, 4].map((n) => (
              <option key={n} value={n}>
                ±{n} 层
              </option>
            ))}
          </select>
        )}

        <div className="toolbar-spacer" />

        <div className="look-row">
          <Tip content="拖动圆盘调整视线方向，eye_ 开头的物体会跟随" side="bottom">
            <span className="look-label">
              <Crosshair size={12} />
              视线
            </span>
          </Tip>
          <div className="look-pad" onMouseDown={lookPad} onMouseMove={(e) => e.buttons === 1 && lookPad(e)}>
            <div
              className="look-dot"
              style={{
                left: `${((scene.look.x + 1) / 2) * 100}%`,
                top: `${((scene.look.y + 1) / 2) * 100}%`,
              }}
            />
          </div>
          <button type="button" className="ghost sm" onClick={() => onLookChange({ x: 0, y: 0 })}>
            复位
          </button>
        </div>
      </div>

      <div className={`canvas-stage${panning ? ' is-panning' : ''}`} ref={stageRef}>
        <ContextMenu items={contextMenuItems}>
          <canvas
            ref={canvasRef}
            style={{ transform: `translate(${view.x}px, ${view.y}px)` }}
            onMouseDown={onPointerDown}
            onMouseMove={onPointerMove}
            onMouseUp={onPointerUp}
            onMouseLeave={onPointerUp}
            onDoubleClick={onDoubleClick}
            onContextMenu={(e) => {
              // pick what's under the cursor so the menu acts on it
              const p = toLocal(e);
              // 右键落在轨迹段上：删除该段，不弹菜单
              if (selectedId && !playing && showMotionPaths) {
                const mp = selectedMotion();
                if (mp?.points.length) {
                  const seg = hitTestMotionSegment(mp.points, p.x, p.y, !!mp.closed, 7 / view.scale);
                  if (seg != null) {
                    e.preventDefault();
                    e.stopPropagation();
                    onDragStart?.();
                    onMotionPathChange(deleteMotionSegment(mp, seg));
                    onMotionSelectSeg(null);
                    onCommit();
                    return;
                  }
                }
              }
              const id = hitTest(resolved, p.x, p.y);
              if (id) {
                if (!selectionIds.includes(id)) onSelectionChange([id]);
                onSelect(id);
              } else {
                onSelect(null);
                onSelectionChange([]);
              }
            }}
          />
        </ContextMenu>
      </div>
    </div>
  );
}
