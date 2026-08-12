import { useState } from 'react';
import { EaseCurve, LarkObject, MotionPath } from '../model/schema';
import {
  appendMotionSegment,
  autoCurveAllSegments,
  createMotionPathSegment,
  deleteMotionSegment,
  ensureSegmentCurve,
  makeSegmentStraight,
  motionSegmentCount,
  redistributeMotionTimings,
  syncMotionSegmentTimings,
  withGlobalWindowFromSegments,
} from '../runtime/motionPath';
import { getObjectCenter, toDisplayCoords } from '../runtime/render';

const CURVES: { value: EaseCurve; label: string }[] = [
  { value: 'linear', label: '线性' },
  { value: 'easeIn', label: '缓入' },
  { value: 'easeOut', label: '缓出' },
  { value: 'easeInOut', label: '缓入缓出' },
];

/** 填充 / 描边 / 圆角 */
export function AppearancePanel({
  object,
  onChangeProp,
  onChangeCornerRadius,
}: {
  object: LarkObject;
  onChangeProp: (prop: string, value: number | string | boolean) => void;
  onChangeCornerRadius: (r: number) => void;
}) {
  const p = object.props;
  const maxR = Math.max(1, Math.min(p.frame.w, p.frame.h) / 2);
  return (
    <>
      <h4>外观</h4>
      <label className="field checkbox-field">
        <input
          type="checkbox"
          checked={p.fill !== false}
          onChange={(e) => onChangeProp('fill', e.target.checked)}
        />
        填充
      </label>
      <label className="field">
        描边宽度
        <input
          type="number"
          min={0}
          step={0.5}
          value={p.strokeWidth ?? 0}
          onChange={(e) => onChangeProp('strokeWidth', Math.max(0, Number(e.target.value)))}
        />
      </label>
      <label className="field">
        圆角
        <div className="slider-wrap">
          <input
            type="range"
            min={0}
            max={maxR}
            step={0.5}
            value={Math.min(p.cornerRadius ?? 0, maxR)}
            onChange={(e) => onChangeCornerRadius(Number(e.target.value))}
          />
          <input
            type="number"
            min={0}
            step={0.5}
            value={Number((p.cornerRadius ?? 0).toFixed(2))}
            onChange={(e) => onChangeCornerRadius(Math.max(0, Number(e.target.value)))}
          />
        </div>
      </label>
      <p className="hint">圆角会把图形烘焙成可编辑路径点（含弧中点），原尖角保留为底稿。</p>
    </>
  );
}

/** 物体中心坐标（左下角为原点，Y 向上） */
export function CenterFields({
  object,
  canvasH,
  onSetCenter,
}: {
  object: LarkObject;
  canvasH: number;
  onSetCenter: (dispX: number, dispY: number) => void;
}) {
  const c = getObjectCenter(object);
  const disp = toDisplayCoords(c.x, c.y, canvasH);
  return (
    <>
      <h4>中心坐标</h4>
      <div className="row2">
        <label>
          中心 X
          <input
            type="number"
            step={1}
            value={Math.round(disp.x)}
            onChange={(e) => onSetCenter(Number(e.target.value), disp.y)}
          />
        </label>
        <label>
          中心 Y
          <input
            type="number"
            step={1}
            value={Math.round(disp.y)}
            onChange={(e) => onSetCenter(disp.x, Number(e.target.value))}
          />
        </label>
      </div>
      <p className="hint">坐标原点在画布左下角，Y 向上。也可直接拖画布上的红色中心点。</p>
    </>
  );
}

/** 中心运动轨迹：分段时间 + 逐段坐标 */
export function MotionPathPanel({
  object,
  canvasH,
  stateDuration,
  drawing,
  onToggleDrawing,
  selectedSeg,
  onSelectSeg,
  onChange,
}: {
  object: LarkObject;
  canvasH: number;
  stateDuration: number;
  drawing: boolean;
  onToggleDrawing: (on: boolean) => void;
  selectedSeg: number | null;
  onSelectSeg: (i: number | null) => void;
  onChange: (mp: MotionPath | undefined) => void;
}) {
  const mp = object.motionPath;
  const segCount = mp ? motionSegmentCount(mp.points, !!mp.closed) : 0;
  const timings = mp ? syncMotionSegmentTimings(mp) : [];
  const center = getObjectCenter(object);
  const centerDisp = toDisplayCoords(center.x, center.y, canvasH);

  const [nx, setNx] = useState(() => Math.round(centerDisp.x + 40));
  const [ny, setNy] = useState(() => Math.round(centerDisp.y));
  const [nt0, setNt0] = useState(0);
  const [nt1, setNt1] = useState(() => Math.max(0.2, stateDuration || 1));

  const patch = (next: Partial<MotionPath>) => {
    if (!mp) return;
    onChange({ ...mp, ...next });
  };

  const setSegTime = (i: number, field: 't0' | 't1', v: number) => {
    if (!mp) return;
    const segs = syncMotionSegmentTimings(mp).map((s, k) => (k === i ? { ...s, [field]: v } : s));
    onChange(withGlobalWindowFromSegments({ ...mp, segments: segs }));
  };

  const setPointCoord = (index: number, field: 'x' | 'y', dispV: number) => {
    if (!mp?.points[index]) return;
    const pts = mp.points.map((p) => ({ ...p }));
    const canvasV = field === 'y' ? canvasH - dispV : dispV;
    const d = canvasV - pts[index][field];
    pts[index][field] = canvasV;
    // 手柄跟随锚点平移，保持段形状
    const hk = field === 'x' ? (['ix', 'ox'] as const) : (['iy', 'oy'] as const);
    for (const k of hk) {
      if (pts[index][k] != null) pts[index][k] = (pts[index][k] as number) + d;
    }
    onChange({ ...mp, points: pts });
  };

  const addFirstSegment = () => {
    onChange(
      createMotionPathSegment(
        { x: center.x, y: center.y },
        { x: nx, y: canvasH - ny },
        nt0,
        nt1,
      ),
    );
  };

  const appendSegment = () => {
    if (!mp) return;
    onChange(appendMotionSegment(mp, { x: nx, y: canvasH - ny }, nt0, nt1));
  };

  return (
    <>
      <h4>运动轨迹</h4>
      {!mp?.points?.length ? (
        <>
          <p className="hint">
            输入终点坐标与时间添加首段（起点＝当前中心），或点「开始画轨迹」在画布上点击加点。
          </p>
          <div className="motion-seg-add-form">
            <div className="row2">
              <label>
                终点 X
                <input type="number" value={nx} onChange={(e) => setNx(Number(e.target.value))} />
              </label>
              <label>
                终点 Y
                <input type="number" value={ny} onChange={(e) => setNy(Number(e.target.value))} />
              </label>
            </div>
            <div className="row2">
              <label>
                开始 (s)
                <input
                  type="number"
                  step={0.05}
                  min={0}
                  value={nt0}
                  onChange={(e) => setNt0(Number(e.target.value))}
                />
              </label>
              <label>
                结束 (s)
                <input
                  type="number"
                  step={0.05}
                  min={0}
                  value={nt1}
                  onChange={(e) => setNt1(Number(e.target.value))}
                />
              </label>
            </div>
            <button type="button" onClick={addFirstSegment}>
              添加首段
            </button>
          </div>
          <button type="button" onClick={() => onToggleDrawing(!drawing)}>
            {drawing ? '完成画轨迹' : '开始画轨迹'}
          </button>
        </>
      ) : (
        <>
          <label className="field checkbox-field">
            <input
              type="checkbox"
              checked={mp.enabled}
              onChange={(e) => patch({ enabled: e.target.checked })}
            />
            启用轨迹（播放时跟随）
          </label>
          <label className="field checkbox-field">
            <input
              type="checkbox"
              checked={!!mp.closed}
              onChange={(e) => patch({ closed: e.target.checked })}
            />
            闭合轨迹
          </label>
          <label className="field">
            缓动
            <select value={mp.curve} onChange={(e) => patch({ curve: e.target.value as EaseCurve })}>
              {CURVES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>

          <div className="motion-path-tools">
            <button type="button" onClick={() => onToggleDrawing(!drawing)}>
              {drawing ? '完成画轨迹' : '继续画轨迹'}
            </button>
            <button
              type="button"
              onClick={() => onChange(redistributeMotionTimings(mp, stateDuration))}
            >
              均分时段
            </button>
            <button
              type="button"
              onClick={() => onChange({ ...mp, points: autoCurveAllSegments(mp.points, !!mp.closed) })}
            >
              全部加弯曲
            </button>
            <button type="button" onClick={() => onChange(undefined)}>
              清除轨迹
            </button>
          </div>

          <p className="hint">
            {segCount} 段 · 状态时长 {stateDuration.toFixed(2)}s · 播放头落在某段时间窗内时走该段。
          </p>

          <div className="motion-seg-tabs">
            {Array.from({ length: segCount }, (_, i) => (
              <button
                key={i}
                type="button"
                className={selectedSeg === i ? 'active' : ''}
                onClick={() => onSelectSeg(selectedSeg === i ? null : i)}
              >
                段 {i + 1}
              </button>
            ))}
          </div>

          {selectedSeg != null && selectedSeg < segCount && (
            <div className="motion-seg-editor">
              <div className="motion-seg-title">段 {selectedSeg + 1}</div>
              <div className="row2">
                <label>
                  本段开始 (s)
                  <input
                    type="number"
                    step={0.05}
                    min={0}
                    value={timings[selectedSeg]?.t0 ?? 0}
                    onChange={(e) => setSegTime(selectedSeg, 't0', Number(e.target.value))}
                  />
                </label>
                <label>
                  本段结束 (s)
                  <input
                    type="number"
                    step={0.05}
                    min={0}
                    value={timings[selectedSeg]?.t1 ?? 0}
                    onChange={(e) => setSegTime(selectedSeg, 't1', Number(e.target.value))}
                  />
                </label>
              </div>
              {[selectedSeg, (selectedSeg + 1) % mp.points.length].map((pi, k) => {
                const pt = mp.points[pi];
                if (!pt) return null;
                return (
                  <div className="row2" key={`${pi}_${k}`}>
                    <label>
                      {k === 0 ? '起点 X' : '终点 X'}
                      <input
                        type="number"
                        value={Math.round(pt.x)}
                        onChange={(e) => setPointCoord(pi, 'x', Number(e.target.value))}
                      />
                    </label>
                    <label>
                      {k === 0 ? '起点 Y' : '终点 Y'}
                      <input
                        type="number"
                        value={Math.round(canvasH - pt.y)}
                        onChange={(e) => setPointCoord(pi, 'y', Number(e.target.value))}
                      />
                    </label>
                  </div>
                );
              })}
              <div className="motion-path-tools">
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...mp,
                      points: ensureSegmentCurve(mp.points, selectedSeg, !!mp.closed),
                    })
                  }
                >
                  加弯曲手柄
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...mp,
                      points: makeSegmentStraight(mp.points, selectedSeg, !!mp.closed),
                    })
                  }
                >
                  改为直线
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onChange(deleteMotionSegment(mp, selectedSeg));
                    onSelectSeg(null);
                  }}
                >
                  删除此段
                </button>
              </div>
            </div>
          )}

          <div className="motion-seg-add">
            <div className="motion-seg-title">追加段（起点接上一段终点）</div>
            <div className="row2">
              <label>
                终点 X
                <input type="number" value={nx} onChange={(e) => setNx(Number(e.target.value))} />
              </label>
              <label>
                终点 Y
                <input type="number" value={ny} onChange={(e) => setNy(Number(e.target.value))} />
              </label>
            </div>
            <div className="row2">
              <label>
                开始 (s)
                <input
                  type="number"
                  step={0.05}
                  min={0}
                  value={nt0}
                  onChange={(e) => setNt0(Number(e.target.value))}
                />
              </label>
              <label>
                结束 (s)
                <input
                  type="number"
                  step={0.05}
                  min={0}
                  value={nt1}
                  onChange={(e) => setNt1(Number(e.target.value))}
                />
              </label>
            </div>
            <button type="button" onClick={appendSegment}>
              追加段
            </button>
          </div>
        </>
      )}
    </>
  );
}

/** 物体变形动画：当前物体在 t0→t1 形变成目标物体 */
export function MorphPanel({
  object,
  others,
  playhead,
  stateDuration,
  onMorphTo,
}: {
  object: LarkObject;
  others: LarkObject[];
  playhead: number;
  stateDuration: number;
  onMorphTo: (toId: string, t0: number, t1: number, curve: EaseCurve) => void;
}) {
  const [toId, setToId] = useState('');
  const [t0, setT0] = useState(() => Number(playhead.toFixed(2)));
  const [t1, setT1] = useState(() => Number(Math.max(playhead + 0.5, stateDuration).toFixed(2)));
  const [curve, setCurve] = useState<EaseCurve>('easeInOut');

  return (
    <>
      <h4>物体变形动画</h4>
      <p className="hint">
        「{object.name}」在时间段内形变成目标：形状、宽高、缩放、颜色对齐目标，位置留在原地（不飞到目标坐标）。
      </p>
      <label className="field">
        变成
        <select value={toId} onChange={(e) => setToId(e.target.value)}>
          <option value="">选择目标物体…</option>
          {others.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
      </label>
      <div className="row2">
        <label>
          变形开始 (s)
          <input
            type="number"
            step={0.05}
            min={0}
            value={t0}
            onChange={(e) => setT0(Number(e.target.value))}
          />
        </label>
        <label>
          变形结束 (s)
          <input
            type="number"
            step={0.05}
            min={0}
            value={t1}
            onChange={(e) => setT1(Number(e.target.value))}
          />
        </label>
      </div>
      <label className="field">
        缓动
        <select value={curve} onChange={(e) => setCurve(e.target.value as EaseCurve)}>
          {CURVES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </label>
      <button type="button" disabled={!toId} onClick={() => toId && onMorphTo(toId, t0, t1, curve)}>
        生成变形动画
      </button>
      <p className="hint">目标物体可在左侧图层列表隐藏，不影响作为变形目标。</p>
    </>
  );
}
