import { useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUpToLine,
  Copy,
  Eye,
  EyeOff,
  FlipHorizontal,
  FlipVertical,
  Layers,
  Trash2,
} from 'lucide-react';
import { LarkObject, ObjType } from '../model/schema';
import { LINE_PRESETS, SHAPE_PRESETS } from '../runtime/pathMorph';
import { ContextMenu } from '../ui/Menu';
import { TYPE_ICON, TYPE_LABEL } from './labels';
import { Tip } from '../ui/Tooltip';

interface Props {
  objects: LarkObject[];
  selectedId: string | null;
  /** marquee selection — rows in here get a lighter highlight than the primary */
  selectionIds: string[];
  onSelect: (id: string) => void;
  onAdd: (type: ObjType) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onRename: (id: string, name: string) => void;
  onFlip: (id: string, axis: 'h' | 'v') => void;
  onToggleHidden: (id: string) => void;
  /** indices are into the underlying array (bottom-first) */
  onReorder: (from: number, to: number) => void;
}


export function ObjectList({
  objects,
  selectedId,
  selectionIds,
  onSelect,
  onAdd,
  onDuplicate,
  onDelete,
  onRename,
  onFlip,
  onToggleHidden,
  onReorder,
}: Props) {
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [dropAt, setDropAt] = useState<number | null>(null);
  // a draggable element swallows text selection, so disable it while renaming
  const [renamingId, setRenamingId] = useState<string | null>(null);

  // Photoshop convention: first row is the topmost layer, so display reversed.
  const rows = objects.map((o, i) => ({ object: o, index: i })).reverse();
  const last = objects.length - 1;

  const finishDrop = (displayIndex: number) => {
    if (dragFrom == null) return;
    const to = last - displayIndex;
    if (to !== dragFrom) onReorder(dragFrom, to);
    setDragFrom(null);
    setDropAt(null);
  };

  return (
    <div className="panel">
      <div className="panel-header">
        <h3>
          <Layers size={12} />
          图层
          <span className="panel-count">{objects.length}</span>
        </h3>
      </div>

      <div className="shape-palette">
        {SHAPE_PRESETS.map((s) => (
          <Tip key={s.type} content={`添加${s.label}`}>
            <button type="button" onClick={() => onAdd(s.type)}>
              <span className="shape-icon">{s.icon}</span>
              <span>{s.label}</span>
            </button>
          </Tip>
        ))}
      </div>

      <div className="palette-title">线条</div>
      <div className="shape-palette shape-palette-lines">
        {LINE_PRESETS.map((s) => (
          <Tip key={s.type} content={`添加${s.label}（开放路径 + 描边，可在右侧调描边宽度）`}>
            <button type="button" onClick={() => onAdd(s.type)}>
              <span className="shape-icon">{s.icon}</span>
              <span>{s.label}</span>
            </button>
          </Tip>
        ))}
      </div>

      <ul className="list layer-list">
        {rows.map(({ object: o, index }, display) => (
          <ContextMenu
            key={o.id}
            items={[
              { label: '复制', icon: Copy, shortcut: 'Ctrl+D', onClick: () => onDuplicate(o.id) },
              {
                label: o.hidden ? '显示' : '隐藏',
                icon: o.hidden ? Eye : EyeOff,
                onClick: () => onToggleHidden(o.id),
              },
              { kind: 'divider' },
              { label: '水平翻转', icon: FlipHorizontal, onClick: () => onFlip(o.id, 'h') },
              { label: '垂直翻转', icon: FlipVertical, onClick: () => onFlip(o.id, 'v') },
              { kind: 'divider' },
              {
                label: '移到顶层',
                icon: ArrowUpToLine,
                disabled: index === last,
                onClick: () => onReorder(index, last),
              },
              {
                label: '移到底层',
                icon: ArrowDownToLine,
                disabled: index === 0,
                onClick: () => onReorder(index, 0),
              },
              { kind: 'divider' },
              { label: '删除', icon: Trash2, shortcut: 'Del', danger: true, onClick: () => onDelete(o.id) },
            ]}
          >
            <li
              className={`layer-row${o.id === selectedId ? ' active' : ''}${
                o.id !== selectedId && selectionIds.includes(o.id) ? ' co-selected' : ''
              }${o.hidden ? ' is-hidden' : ''}${dropAt === display ? ' drop-target' : ''}`}
              draggable={renamingId !== o.id}
              onDragStart={() => setDragFrom(index)}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragFrom != null) setDropAt(display);
              }}
              onDragLeave={() => setDropAt((d) => (d === display ? null : d))}
              onDrop={(e) => {
                e.preventDefault();
                finishDrop(display);
              }}
              onDragEnd={() => {
                setDragFrom(null);
                setDropAt(null);
              }}
              onClick={() => onSelect(o.id)}
              onContextMenu={() => onSelect(o.id)}
            >
              <Tip content={o.hidden ? '显示（隐藏的图层不会导出）' : '隐藏'}>
                <button
                  type="button"
                  className="ghost sm icon-btn layer-eye"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleHidden(o.id);
                  }}
                >
                  {o.hidden ? <EyeOff size={12} /> : <Eye size={12} />}
                </button>
              </Tip>
              <span className="type-tag" title={TYPE_LABEL[o.type] || o.type}>
                {TYPE_ICON[o.type] || '●'}
              </span>
              <input
                className="inline-name"
                value={o.name}
                onChange={(e) => onRename(o.id, e.target.value)}
                onClick={(e) => e.stopPropagation()}
                onPointerDown={() => setRenamingId(o.id)}
                onFocus={() => setRenamingId(o.id)}
                onBlur={() => setRenamingId((cur) => (cur === o.id ? null : cur))}
              />
              <div className="row-actions" onClick={(e) => e.stopPropagation()}>
                <Tip content="复制图层">
                  <button type="button" className="ghost sm icon-btn" onClick={() => onDuplicate(o.id)}>
                    <Copy size={12} />
                  </button>
                </Tip>
                <Tip content="删除图层">
                  <button
                    type="button"
                    className="ghost sm icon-btn danger-btn"
                    onClick={() => onDelete(o.id)}
                  >
                    <Trash2 size={12} />
                  </button>
                </Tip>
              </div>
            </li>
          </ContextMenu>
        ))}
      </ul>

      <p className="hint">上层覆盖下层 · 拖拽调整顺序 · 眼睛图标控制显示</p>
    </div>
  );
}
