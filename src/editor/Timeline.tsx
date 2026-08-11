import { useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronRight, Filter, Pause, Play, SkipBack } from 'lucide-react';
import { Keyframe, LarkObject, LarkState, Track } from '../model/schema';
import { Tip } from '../ui/Tooltip';
import { PROP_LABEL, TYPE_ICON } from './labels';
import type { SelectedKeyframe } from './KeyframeDetail';

export type { SelectedKeyframe };

interface Props {
  state: LarkState | null;
  playhead: number;
  playing: boolean;
  selectedId: string | null;
  selectedKeyframe: SelectedKeyframe | null;
  onSeek: (t: number) => void;
  onTogglePlay: () => void;
  onSelectObject: (id: string) => void;
  onSelectKeyframe: (sel: SelectedKeyframe) => void;
  onClearKeyframeSelection: () => void;
  onMoveKeyframe: (objectId: string, prop: string, index: number, newT: number) => void;
  onDeleteKeyframeAt: (objectId: string, prop: string, index: number) => void;
}

function timeFromClientX(clientX: number, laneEl: HTMLElement, duration: number) {
  const rect = laneEl.getBoundingClientRect();
  const x = clientX - rect.left;
  const t = (x / Math.max(1, rect.width)) * duration;
  return Math.max(0, Math.min(duration, t));
}

interface Group {
  object: LarkObject;
  tracks: Track[];
  keyframeCount: number;
}

export function Timeline({
  state,
  playhead,
  playing,
  selectedId,
  selectedKeyframe,
  onSeek,
  onTogglePlay,
  onSelectObject,
  onSelectKeyframe,
  onClearKeyframeSelection,
  onMoveKeyframe,
  onDeleteKeyframeAt,
}: Props) {
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());
  const [soloSelected, setSoloSelected] = useState(false);
  const scrubRef = useRef<HTMLDivElement>(null);

  const duration = Math.max(0.1, state?.duration ?? 1);

  // group tracks by object, ordered to match the layer list
  const groups = useMemo<Group[]>(() => {
    if (!state) return [];
    const byObject = new Map<string, Track[]>();
    for (const t of state.tracks) {
      if (!t.keyframes.length) continue;
      const list = byObject.get(t.objectId);
      if (list) list.push(t);
      else byObject.set(t.objectId, [t]);
    }
    return state.objects
      .filter((o) => byObject.has(o.id))
      .map((o) => {
        const tracks = byObject.get(o.id)!;
        return {
          object: o,
          tracks,
          keyframeCount: tracks.reduce((n, t) => n + t.keyframes.length, 0),
        };
      });
  }, [state]);

  const visible = soloSelected && selectedId ? groups.filter((g) => g.object.id === selectedId) : groups;

  const ticks = useMemo(() => {
    const n = Math.min(12, Math.max(4, Math.round(duration * 2)));
    const arr: number[] = [];
    for (let i = 0; i <= n; i++) arr.push((i / n) * duration);
    return arr;
  }, [duration]);

  if (!state) return null;

  const seekFromEvent = (clientX: number) => {
    const el = scrubRef.current;
    if (!el) return;
    onSeek(timeFromClientX(clientX, el, duration));
    onClearKeyframeSelection();
  };

  const toggleGroup = (id: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const totalKeyframes = groups.reduce((n, g) => n + g.keyframeCount, 0);

  return (
    <div className="timeline">
      <div className="timeline-controls">
        <Tip content={playing ? '暂停' : '播放'} shortcut="空格" side="top">
          <button type="button" className={`play-btn${playing ? ' is-playing' : ''}`} onClick={onTogglePlay}>
            {playing ? <Pause size={13} /> : <Play size={13} />}
            {playing ? '暂停' : '播放'}
          </button>
        </Tip>
        <Tip content="回到开头" side="top">
          <button type="button" className="ghost icon-btn" onClick={() => onSeek(0)}>
            <SkipBack size={14} />
          </button>
        </Tip>
        <span className="time-readout">
          {playhead.toFixed(2)}
          <span className="time-total"> / {duration.toFixed(2)}s</span>
        </span>

        <div className="timeline-spacer" />

        <span className="muted">
          {groups.length} 个物体 · {totalKeyframes} 关键帧
        </span>
        <Tip content={soloSelected ? '显示全部物体的轨道' : '只显示选中物体的轨道'} side="top">
          <button
            type="button"
            className={`toggle-chip${soloSelected ? ' on' : ''}`}
            onClick={() => setSoloSelected((v) => !v)}
          >
            <Filter size={12} />
            只看选中
          </button>
        </Tip>
      </div>

      <div className="timeline-body">
        <div className="track-row ruler-row">
          <span className="track-label">时间</span>
          <div
            className="track-lane scrub-lane"
            ref={scrubRef}
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
              seekFromEvent(e.clientX);
              const onMove = (ev: PointerEvent) => seekFromEvent(ev.clientX);
              const onUp = () => {
                window.removeEventListener('pointermove', onMove);
                window.removeEventListener('pointerup', onUp);
              };
              window.addEventListener('pointermove', onMove);
              window.addEventListener('pointerup', onUp);
            }}
          >
            <div className="playhead" style={{ left: `${(playhead / duration) * 100}%` }} />
            {ticks.map((t) => (
              <span key={t} className="tick" style={{ left: `${(t / duration) * 100}%` }}>
                <i />
                <em>{t.toFixed(1)}</em>
              </span>
            ))}
          </div>
        </div>

        <div className="timeline-tracks">
          {visible.map((g) => {
            const isCollapsed = collapsed.has(g.object.id);
            const isSelected = g.object.id === selectedId;
            return (
              <div className={`track-group${isSelected ? ' selected' : ''}`} key={g.object.id}>
                <div className="track-row group-row" onClick={() => onSelectObject(g.object.id)}>
                  <span className="track-label group-label">
                    <button
                      type="button"
                      className="ghost sm icon-btn group-caret"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleGroup(g.object.id);
                      }}
                    >
                      {isCollapsed ? <ChevronRight size={13} /> : <ChevronDown size={13} />}
                    </button>
                    <span className="group-type">{TYPE_ICON[g.object.type] || '●'}</span>
                    <span className="group-name" title={g.object.name}>
                      {g.object.name}
                    </span>
                    <span className="group-count">{g.keyframeCount}</span>
                  </span>
                  <div className="track-lane group-lane">
                    <div className="playhead" style={{ left: `${(playhead / duration) * 100}%` }} />
                    {isCollapsed &&
                      g.tracks.flatMap((t) =>
                        t.keyframes.map((kf, i) => (
                          <span
                            key={`${t.prop}-${i}`}
                            className="kf-dot ghost-dot"
                            style={{ left: `${(kf.t / duration) * 100}%` }}
                          />
                        )),
                      )}
                  </div>
                </div>

                {!isCollapsed &&
                  g.tracks.map((track) => (
                    <div className="track-row prop-row" key={`${track.objectId}:${track.prop}`}>
                      <span className="track-label prop-label-cell" title={PROP_LABEL[track.prop] || track.prop}>
                        {PROP_LABEL[track.prop] || track.prop}
                      </span>
                      <div
                        className="track-lane"
                        onClick={(e) => {
                          onSeek(timeFromClientX(e.clientX, e.currentTarget, duration));
                          onClearKeyframeSelection();
                        }}
                      >
                        <div className="playhead" style={{ left: `${(playhead / duration) * 100}%` }} />
                        {track.keyframes.map((kf, i) => {
                          const active =
                            selectedKeyframe?.objectId === track.objectId &&
                            selectedKeyframe?.prop === track.prop &&
                            selectedKeyframe?.index === i;
                          return (
                            <button
                              key={`${kf.t}-${i}`}
                              type="button"
                              className={`kf-dot ${active ? 'active' : ''}`}
                              style={{ left: `${(kf.t / duration) * 100}%` }}
                              title={`${g.object.name} › ${PROP_LABEL[track.prop] || track.prop} @ ${kf.t.toFixed(2)}s = ${kf.value}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                onSeek(kf.t);
                                onSelectKeyframe({
                                  objectId: track.objectId,
                                  objectName: g.object.name,
                                  prop: track.prop,
                                  index: i,
                                  keyframe: { ...kf },
                                });
                              }}
                              onContextMenu={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                onDeleteKeyframeAt(track.objectId, track.prop, i);
                                onClearKeyframeSelection();
                              }}
                              onPointerDown={(e) => {
                                if (e.button !== 0) return;
                                e.stopPropagation();
                                const lane = e.currentTarget.parentElement as HTMLElement;
                                let moved = false;
                                const onMove = (ev: PointerEvent) => {
                                  moved = true;
                                  const t = timeFromClientX(ev.clientX, lane, duration);
                                  onMoveKeyframe(track.objectId, track.prop, i, t);
                                };
                                const onUp = (ev: PointerEvent) => {
                                  window.removeEventListener('pointermove', onMove);
                                  window.removeEventListener('pointerup', onUp);
                                  if (moved) {
                                    const t = timeFromClientX(ev.clientX, lane, duration);
                                    onSelectKeyframe({
                                      objectId: track.objectId,
                                      objectName: g.object.name,
                                      prop: track.prop,
                                      index: i,
                                      keyframe: { ...kf, t },
                                    });
                                  }
                                };
                                window.addEventListener('pointermove', onMove);
                                window.addEventListener('pointerup', onUp);
                              }}
                            />
                          );
                        })}
                      </div>
                    </div>
                  ))}
              </div>
            );
          })}

          {!visible.length && (
            <p className="hint timeline-empty">
              {soloSelected && selectedId
                ? '该物体还没有关键帧 — 关掉「只看选中」可查看其他物体'
                : '暂无关键帧 — 开启「自动关键帧」后拖动物体即可，或点属性面板的 ◆'}
            </p>
          )}
        </div>
      </div>

    </div>
  );
}
