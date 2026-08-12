import { useEffect, useState } from 'react';
import { Diamond, Frame, PenTool, SlidersHorizontal, Spline, Squircle } from 'lucide-react';
import {
  AnimatableProp,
  EaseCurve,
  Keyframe,
  LarkObject,
  LarkState,
  MotionPath,
  ObjType,
  getPropValue,
} from '../model/schema';
import { LINE_PRESETS, SHAPE_PRESETS } from '../runtime/pathMorph';
import { AppearancePanel, CenterFields, MorphPanel, MotionPathPanel } from './MotionMorphPanels';
import { ColorField } from '../ui/ColorField';
import { Tip } from '../ui/Tooltip';
import { KeyframeDetail, SelectedKeyframe } from './KeyframeDetail';

interface Props {
  object: LarkObject | null;
  state: LarkState | null;
  playhead: number;
  canvas: { w: number; h: number };
  onCanvasSizeChange: (w: number, h: number) => void;
  selectedKeyframe: SelectedKeyframe | null;
  onSeek: (t: number) => void;
  onUpdateKeyframe: (objectId: string, prop: string, index: number, patch: Partial<Keyframe>) => void;
  onDeleteKeyframeAt: (objectId: string, prop: string, index: number) => void;
  onClearKeyframeSelection: () => void;
  autoKeyframe: boolean;
  onAutoKeyframeChange: (v: boolean) => void;
  allObjects: LarkObject[];
  onChangeProp: (prop: AnimatableProp | string, value: number | string | boolean, keyframe?: boolean) => void;
  onAddKeyframe: (prop: AnimatableProp) => void;
  onDeleteKeyframe: (prop: AnimatableProp) => void;
  onCopyTrack: (prop: AnimatableProp, toObjectId: string) => void;
  onCopyAllTracks: (toObjectId: string) => void;
  onChangeAppear: (kind: 'appear' | 'disappear', field: string, value: string | number) => void;
  onConvertToPath: () => void;
  onAddPathKeyframe: () => void;
  onApplyShapePath: (type: ObjType) => void;
  onSmoothAllPath: () => void;
  onCornerAllPath: () => void;
  onChangeCornerRadius: (r: number) => void;
  /** 中心坐标（左下角为原点，Y 向上） */
  onSetCenter: (dispX: number, dispY: number) => void;
  onMorphTo: (toId: string, t0: number, t1: number, curve: EaseCurve) => void;
  onMotionPathChange: (mp: MotionPath | undefined) => void;
  motionDrawing: boolean;
  onToggleMotionDrawing: (on: boolean) => void;
  motionSelectedSeg: number | null;
  onSelectMotionSeg: (i: number | null) => void;
}

const ANIM_PROPS: {
  prop: AnimatableProp;
  label: string;
  min?: number;
  max?: number;
  step?: number;
  slider?: boolean;
}[] = [
  { prop: 'opacity', label: '不透明度', min: 0, max: 1, step: 0.01, slider: true },
  { prop: 'frame.x', label: '位置 X', step: 1 },
  { prop: 'frame.y', label: '位置 Y', step: 1 },
  { prop: 'frame.w', label: '宽度', min: 1, step: 1 },
  { prop: 'frame.h', label: '高度', min: 1, step: 1 },
  { prop: 'scale.x', label: '缩放 X', min: 0.05, max: 3, step: 0.01, slider: true },
  { prop: 'scale.y', label: '缩放 Y', min: 0.05, max: 3, step: 0.01, slider: true },
  { prop: 'translation.x', label: '偏移 X', step: 1 },
  { prop: 'translation.y', label: '偏移 Y', step: 1 },
  { prop: 'rotation.angle', label: '旋转', min: -180, max: 180, step: 1, slider: true },
  { prop: 'transform3D.angle', label: '3D 角度', min: -180, max: 180, step: 1, slider: true },
  { prop: 'transform3D.pivotX', label: '3D 轴 X', min: 0, max: 1, step: 0.05, slider: true },
  { prop: 'transform3D.pivotY', label: '3D 轴 Y', min: 0, max: 1, step: 0.05, slider: true },
];

export function Inspector({
  object,
  state,
  playhead,
  canvas,
  onCanvasSizeChange,
  selectedKeyframe,
  onSeek,
  onUpdateKeyframe,
  onDeleteKeyframeAt,
  onClearKeyframeSelection,
  autoKeyframe,
  onAutoKeyframeChange,
  allObjects,
  onChangeProp,
  onAddKeyframe,
  onDeleteKeyframe,
  onCopyTrack,
  onCopyAllTracks,
  onChangeAppear,
  onConvertToPath,
  onAddPathKeyframe,
  onApplyShapePath,
  onSmoothAllPath,
  onCornerAllPath,
  onChangeCornerRadius,
  onSetCenter,
  onMorphTo,
  onMotionPathChange,
  motionDrawing,
  onToggleMotionDrawing,
  motionSelectedSeg,
  onSelectMotionSeg,
}: Props) {
  if (!object) {
    return (
      <div className="panel inspector">
        <div className="panel-header">
          <h3>
            <Frame size={12} />
            场景
          </h3>
        </div>

        <CanvasSizeFields canvas={canvas} onCanvasSizeChange={onCanvasSizeChange} />

        {state && (
          <>
            <h4>当前状态</h4>
            <div className="row2">
              <label>
                循环时长 (秒)
                <input
                  type="number"
                  step={0.05}
                  min={0.1}
                  value={state.duration}
                  onChange={(e) => onChangeProp('__state.duration', Number(e.target.value))}
                />
              </label>
              <label>
                过渡时长 (秒)
                <input
                  type="number"
                  step={0.05}
                  min={0}
                  value={state.transition.duration}
                  onChange={(e) => onChangeProp('__state.transition.duration', Number(e.target.value))}
                />
              </label>
            </div>
          </>
        )}

        <h4>编辑</h4>
        <label className="check-row">
          <input type="checkbox" checked={autoKeyframe} onChange={(e) => onAutoKeyframeChange(e.target.checked)} />
          自动关键帧（改属性时写入）
        </label>

        <p className="hint">
          选中物体后这里显示它的属性与关键帧。
          <br />
          画布：滚轮缩放 · 中键或空白处拖拽平移。
        </p>
      </div>
    );
  }

  if (!state) return null;

  const p = object.props;
  const others = allObjects.filter((o) => o.id !== object.id);
  const ownTrackCount = state.tracks.filter((t) => t.objectId === object.id).length;
  const ownKeyframeCount = state.tracks
    .filter((t) => t.objectId === object.id)
    .reduce((n, t) => n + t.keyframes.length, 0);

  const hasKfAtPlayhead = (prop: AnimatableProp) => {
    const track = state.tracks.find((t) => t.objectId === object.id && t.prop === prop);
    return !!track?.keyframes.some((k) => Math.abs(k.t - playhead) < 0.02);
  };

  const trackCount = (prop: AnimatableProp) =>
    state.tracks.find((t) => t.objectId === object.id && t.prop === prop)?.keyframes.length || 0;

  return (
    <div className="panel inspector">
      <div className="panel-header">
        <h3>
          <SlidersHorizontal size={12} />
          {object.name}
        </h3>
        {ownKeyframeCount > 0 && <span className="panel-count">{ownKeyframeCount} 帧</span>}
      </div>

      {selectedKeyframe && (
        <KeyframeDetail
          selected={selectedKeyframe}
          duration={state.duration}
          trackKeyframeCount={
            state.tracks.find(
              (t) => t.objectId === selectedKeyframe.objectId && t.prop === selectedKeyframe.prop,
            )?.keyframes.length ?? 0
          }
          isLastOnTrack={
            selectedKeyframe.index ===
            (state.tracks.find(
              (t) => t.objectId === selectedKeyframe.objectId && t.prop === selectedKeyframe.prop,
            )?.keyframes.length ?? 0) -
              1
          }
          onSeek={onSeek}
          onUpdate={onUpdateKeyframe}
          onDelete={onDeleteKeyframeAt}
          onClose={onClearKeyframeSelection}
        />
      )}

      <label className="check-row">
        <input type="checkbox" checked={autoKeyframe} onChange={(e) => onAutoKeyframeChange(e.target.checked)} />
        自动关键帧
      </label>

      {others.length > 0 && (
        <div className="copy-all-tracks">
          <label className="field">
            复制全部关键帧到
            <select
              defaultValue=""
              disabled={ownTrackCount === 0}
              title={
                ownTrackCount === 0
                  ? '当前物体没有关键帧'
                  : `将本物体 ${ownTrackCount} 条轨道共 ${ownKeyframeCount} 个关键帧复制到目标（覆盖同名属性）`
              }
              onChange={(e) => {
                if (e.target.value) {
                  onCopyAllTracks(e.target.value);
                  e.target.value = '';
                }
              }}
            >
              <option value="">
                {ownTrackCount === 0 ? '（无关键帧可复制）' : `选择目标物体…（${ownTrackCount} 轨 / ${ownKeyframeCount} 帧）`}
              </option>
              {others.map((o) => (
                <option key={o.id} value={o.id}>
                  → {o.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      <div className="path-tools">
        <h4>
          <PenTool size={11} />
          形状 / 路径形变
        </h4>
        <p className="hint">
          点选端点出现控制柄；拖柄默认只动一侧，按住 Alt 镜像；双击端点切换平滑 / 直角。
        </p>
        <div className="shape-preset-grid">
          {SHAPE_PRESETS.map((s) => (
            <Tip key={s.type} content={`应用为${s.label}路径`}>
              <button type="button" onClick={() => onApplyShapePath(s.type)}>
                {s.icon}
              </button>
            </Tip>
          ))}
        </div>
        <div className="shape-preset-grid shape-palette-lines">
          {LINE_PRESETS.map((s) => (
            <Tip key={s.type} content={`应用为${s.label}（开放路径 + 描边）`}>
              <button type="button" onClick={() => onApplyShapePath(s.type)}>
                {s.icon}
              </button>
            </Tip>
          ))}
        </div>
        <div className="anchor-presets">
          <button type="button" onClick={onConvertToPath}>
            <Squircle size={12} />
            {object.type === 'path' ? '按原形重置' : '转为可形变路径'}
          </button>
          <button type="button" onClick={onAddPathKeyframe}>
            <Diamond size={12} />
            打路径关键帧
          </button>
        </div>
        <div className="anchor-presets">
          <button type="button" disabled={!object.path?.length} onClick={onSmoothAllPath}>
            <Spline size={12} />
            全部平滑
          </button>
          <button type="button" disabled={!object.path?.length} onClick={onCornerAllPath}>
            全部直角
          </button>
        </div>
        {object.path?.length ? (
          <p className="hint">路径编辑中 · {object.path.length} 端点 · 小方块端点 / 小圆控制柄（类似 PS）</p>
        ) : (
          <p className="hint">点上方图形可换成该形状路径，或先「转为可形变路径」。</p>
        )}
      </div>

      <div className="field">
        颜色
        <ColorField value={p.color} onChange={(hex) => onChangeProp('color', hex, autoKeyframe)} />
      </div>

      <AppearancePanel
        object={object}
        onChangeProp={onChangeProp}
        onChangeCornerRadius={onChangeCornerRadius}
      />

      <CenterFields object={object} canvasH={canvas.h} onSetCenter={onSetCenter} />

      <label className="field">
        视线权重
        <div className="slider-wrap">
          <input
            type="range"
            min={0}
            max={2}
            step={0.1}
            value={p.lookWeight}
            onChange={(e) => onChangeProp('lookWeight', Number(e.target.value))}
          />
          <span className="val-readout">{p.lookWeight.toFixed(1)}</span>
        </div>
      </label>

      {ANIM_PROPS.map(({ prop, label, min, max, step, slider }) => {
        const val = Number(getPropValue(object, prop));
        const active = hasKfAtPlayhead(prop);
        const count = trackCount(prop);
        return (
          <div className={`kf-row ${active ? 'has-kf' : ''}`} key={prop}>
            <label>
              <span className="prop-label">
                {label}
                {count > 0 && <em className="kf-badge">{count}</em>}
              </span>
              {slider ? (
                <div className="slider-wrap">
                  <input
                    type="range"
                    min={min}
                    max={max}
                    step={step}
                    value={val}
                    onChange={(e) => onChangeProp(prop, Number(e.target.value), autoKeyframe)}
                  />
                  <input
                    type="number"
                    step={step}
                    min={min}
                    max={max}
                    value={Number(val.toFixed(3))}
                    onChange={(e) => onChangeProp(prop, Number(e.target.value), autoKeyframe)}
                  />
                </div>
              ) : (
                <input
                  type="number"
                  step={step ?? 1}
                  min={min}
                  max={max}
                  value={Number(val.toFixed(3))}
                  onChange={(e) => onChangeProp(prop, Number(e.target.value), autoKeyframe)}
                />
              )}
            </label>
            <Tip content={active ? '删除此处关键帧' : '在播放头打关键帧'} side="left">
              <button
                type="button"
                className={`icon-btn${active ? ' kf-on' : ''}`}
                onClick={() => (active ? onDeleteKeyframe(prop) : onAddKeyframe(prop))}
              >
                <Diamond size={12} fill={active ? 'currentColor' : 'none'} />
              </button>
            </Tip>
            {others.length > 0 && (
              <select
                className="copy-select"
                defaultValue=""
                title="复制该属性全部关键帧到…"
                onChange={(e) => {
                  if (e.target.value) {
                    onCopyTrack(prop, e.target.value);
                    e.target.value = '';
                  }
                }}
              >
                <option value="">⎘</option>
                {others.map((o) => (
                  <option key={o.id} value={o.id}>
                    → {o.name}
                  </option>
                ))}
              </select>
            )}
          </div>
        );
      })}

      <h4>旋转锚点</h4>
      <div className="row2">
        <label>
          锚点 X
          <input
            type="number"
            step={0.05}
            value={p.rotation.anchorX}
            onChange={(e) => onChangeProp('rotation.anchorX', Number(e.target.value))}
          />
        </label>
        <label>
          锚点 Y
          <input
            type="number"
            step={0.05}
            value={p.rotation.anchorY}
            onChange={(e) => onChangeProp('rotation.anchorY', Number(e.target.value))}
          />
        </label>
      </div>
      <div className="anchor-presets">
        <button type="button" onClick={() => { onChangeProp('rotation.anchorX', 0.5); onChangeProp('rotation.anchorY', 0.5); }}>
          中心
        </button>
        <button type="button" onClick={() => { onChangeProp('rotation.anchorX', 0.5); onChangeProp('rotation.anchorY', 1); }}>
          底部
        </button>
        <button type="button" onClick={() => { onChangeProp('rotation.anchorX', 0); onChangeProp('rotation.anchorY', 0.5); }}>
          左侧
        </button>
        <button type="button" onClick={() => { onChangeProp('rotation.anchorX', 1); onChangeProp('rotation.anchorY', 0.5); }}>
          右侧
        </button>
      </div>

      <MotionPathPanel
        object={object}
        canvasH={canvas.h}
        stateDuration={state?.duration ?? 1}
        drawing={motionDrawing}
        onToggleDrawing={onToggleMotionDrawing}
        selectedSeg={motionSelectedSeg}
        onSelectSeg={onSelectMotionSeg}
        onChange={onMotionPathChange}
      />

      {others.length > 0 && (
        <MorphPanel
          object={object}
          others={others}
          playhead={playhead}
          stateDuration={state?.duration ?? 1}
          onMorphTo={onMorphTo}
        />
      )}

      <h4>出现 / 消失</h4>
      <AppearEditor
        kind="appear"
        type={p.appear.type}
        duration={p.appear.duration}
        curve={p.appear.curve}
        onChange={onChangeAppear}
      />
      <AppearEditor
        kind="disappear"
        type={p.disappear.type}
        duration={p.disappear.duration}
        curve={p.disappear.curve}
        onChange={onChangeAppear}
      />

      <h4>状态过渡</h4>
      <label className="field">
        过渡时长
        <input
          type="number"
          step={0.05}
          value={state.transition.duration}
          onChange={(e) => onChangeProp('__state.transition.duration', Number(e.target.value))}
        />
      </label>
      <label className="field">
        循环时长
        <input
          type="number"
          step={0.05}
          value={state.duration}
          onChange={(e) => onChangeProp('__state.duration', Number(e.target.value))}
        />
      </label>

      <p className="hint">t = {playhead.toFixed(2)}s。◆ 高亮表示此处有关键帧。</p>
    </div>
  );
}

const CANVAS_PRESETS: { label: string; w: number; h: number; note?: string }[] = [
  { label: '240×135', w: 240, h: 135 },
  { label: '128×64', w: 128, h: 64, note: '设备原生' },
  { label: '400×400', w: 400, h: 400 },
  { label: '320×240', w: 320, h: 240 },
];

function CanvasSizeFields({
  canvas,
  onCanvasSizeChange,
}: {
  canvas: { w: number; h: number };
  onCanvasSizeChange: (w: number, h: number) => void;
}) {
  const [w, setW] = useState(canvas.w);
  const [h, setH] = useState(canvas.h);

  useEffect(() => {
    setW(canvas.w);
    setH(canvas.h);
  }, [canvas.w, canvas.h]);

  const apply = () => {
    const nw = Math.max(32, Math.min(1024, Math.round(Number(w) || canvas.w)));
    const nh = Math.max(32, Math.min(1024, Math.round(Number(h) || canvas.h)));
    setW(nw);
    setH(nh);
    if (nw !== canvas.w || nh !== canvas.h) onCanvasSizeChange(nw, nh);
  };

  return (
    <>
      <h4>画布尺寸</h4>
      <div className="row2">
        <label>
          宽
          <input
            type="number"
            min={32}
            max={1024}
            value={w}
            onChange={(e) => setW(Number(e.target.value))}
            onBlur={apply}
            onKeyDown={(e) => e.key === 'Enter' && apply()}
          />
        </label>
        <label>
          高
          <input
            type="number"
            min={32}
            max={1024}
            value={h}
            onChange={(e) => setH(Number(e.target.value))}
            onBlur={apply}
            onKeyDown={(e) => e.key === 'Enter' && apply()}
          />
        </label>
      </div>
      <div className="preset-row">
        {CANVAS_PRESETS.map((p) => (
          <Tip key={p.label} content={p.note ? `${p.label} · ${p.note}` : p.label} side="left">
            <button
              type="button"
              className={canvas.w === p.w && canvas.h === p.h ? 'active-preset' : ''}
              onClick={() => onCanvasSizeChange(p.w, p.h)}
            >
              {p.label}
            </button>
          </Tip>
        ))}
      </div>
    </>
  );
}

function AppearEditor({
  kind,
  type,
  duration,
  curve,
  onChange,
}: {
  kind: 'appear' | 'disappear';
  type: string;
  duration: number;
  curve: EaseCurve;
  onChange: (kind: 'appear' | 'disappear', field: string, value: string | number) => void;
}) {
  return (
    <div className="row2 appear-row">
      <span className="muted">{kind === 'appear' ? '出现' : '消失'}</span>
      <select value={type} onChange={(e) => onChange(kind, 'type', e.target.value)}>
        <option value="fade">淡入淡出</option>
        <option value="scale">缩放</option>
        <option value="fadeScale">淡入+缩放</option>
        <option value="none">无</option>
      </select>
      <input
        type="number"
        step={0.05}
        value={duration}
        title="时长"
        onChange={(e) => onChange(kind, 'duration', Number(e.target.value))}
      />
      <select value={curve} onChange={(e) => onChange(kind, 'curve', e.target.value)}>
        <option value="linear">线性</option>
        <option value="easeIn">缓入</option>
        <option value="easeOut">缓出</option>
        <option value="easeInOut">缓入缓出</option>
      </select>
    </div>
  );
}
