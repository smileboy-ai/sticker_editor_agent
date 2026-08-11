import { AlertTriangle, Diamond, Trash2, X } from 'lucide-react';
import { Keyframe } from '../model/schema';
import { EaseEditor } from '../ui/EaseEditor';
import { PROP_LABEL } from './labels';

export interface SelectedKeyframe {
  objectId: string;
  objectName: string;
  prop: string;
  index: number;
  keyframe: Keyframe;
}

interface Props {
  selected: SelectedKeyframe;
  duration: number;
  /** keyframes on this track — a single one can't animate, so we say so */
  trackKeyframeCount: number;
  isLastOnTrack: boolean;
  onSeek: (t: number) => void;
  onUpdate: (objectId: string, prop: string, index: number, patch: Partial<Keyframe>) => void;
  onDelete: (objectId: string, prop: string, index: number) => void;
  onClose: () => void;
}

function isPathValue(v: Keyframe['value']) {
  return typeof v === 'string' && v.startsWith('[');
}

function isColorValue(v: Keyframe['value']) {
  return typeof v === 'string' && v.startsWith('#');
}

export function KeyframeDetail({
  selected,
  duration,
  trackKeyframeCount,
  isLastOnTrack,
  onSeek,
  onUpdate,
  onDelete,
  onClose,
}: Props) {
  const { objectId, prop, index, keyframe } = selected;
  const patch = (p: Partial<Keyframe>) => onUpdate(objectId, prop, index, p);
  const inert = trackKeyframeCount < 2 ? 'single' : isLastOnTrack ? 'last' : null;

  return (
    <div className="kf-panel">
      <div className="kf-panel-header">
        <span className="kf-panel-title">
          <Diamond size={11} fill="currentColor" />
          关键帧
        </span>
        <button type="button" className="ghost sm icon-btn" onClick={onClose} title="取消选择">
          <X size={13} />
        </button>
      </div>

      <p className="kf-panel-target">
        {selected.objectName}
        <span className="muted"> › {PROP_LABEL[prop] || prop}</span>
      </p>

      <div className="row2">
        <label>
          时间 (秒)
          <input
            type="number"
            step={0.01}
            min={0}
            max={duration}
            value={Number(keyframe.t.toFixed(3))}
            onChange={(e) => {
              const t = Number(e.target.value);
              patch({ t });
              onSeek(t);
            }}
          />
        </label>
        <label>
          数值
          {isPathValue(keyframe.value) || prop === 'path' ? (
            <input
              value={`路径 ${(() => {
                try {
                  return JSON.parse(String(keyframe.value)).length;
                } catch {
                  return '?';
                }
              })()} 点`}
              readOnly
              title="路径关键帧：在画布上改形后重新「打路径关键帧」覆盖"
            />
          ) : isColorValue(keyframe.value) ? (
            <input
              type="color"
              value={String(keyframe.value)}
              onChange={(e) => patch({ value: e.target.value })}
            />
          ) : (
            <input
              type="number"
              step={0.01}
              value={Number(keyframe.value)}
              onChange={(e) => patch({ value: Number(e.target.value) })}
            />
          )}
        </label>
      </div>

      <span className="kf-ease-title">
        缓动曲线
        <span className="muted">（本帧 → 下一帧）</span>
      </span>

      {inert && (
        <p className="kf-warn">
          <AlertTriangle size={13} />
          <span>
            {inert === 'single'
              ? `「${PROP_LABEL[prop] || prop}」只有这 1 个关键帧，曲线不会产生任何变化。把播放头移到别的时间再打一帧，两帧之间才有动画。`
              : `这是「${PROP_LABEL[prop] || prop}」的最后一个关键帧，它后面没有帧，所以这条曲线暂时看不到效果。`}
          </span>
        </p>
      )}

      <EaseEditor value={keyframe.curve} onChange={(curve) => patch({ curve })} />

      <button
        type="button"
        className="danger-btn kf-delete"
        onClick={() => {
          onDelete(objectId, prop, index);
          onClose();
        }}
      >
        <Trash2 size={12} />
        删除此关键帧
      </button>
    </div>
  );
}
