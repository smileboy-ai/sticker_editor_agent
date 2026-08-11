import { Copy, Layers, Plus, Trash2 } from 'lucide-react';
import { LarkState } from '../model/schema';
import { ContextMenu } from '../ui/Menu';
import { Tip } from '../ui/Tooltip';

interface Props {
  states: LarkState[];
  activeId: string;
  onSelect: (id: string) => void;
  onAdd: () => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onRename: (id: string, name: string) => void;
}

export function StateList({ states, activeId, onSelect, onAdd, onDuplicate, onDelete, onRename }: Props) {
  const last = states.length <= 1;

  return (
    <div className="panel">
      <div className="panel-header">
        <h3>
          <Layers size={12} />
          状态
          <span className="panel-count">{states.length}</span>
        </h3>
        <Tip content="新建状态">
          <button type="button" className="ghost sm icon-btn" onClick={onAdd}>
            <Plus size={14} />
          </button>
        </Tip>
      </div>

      <ul className="list">
        {states.map((s) => (
          <ContextMenu
            key={s.id}
            items={[
              { label: '复制状态', icon: Copy, onClick: () => onDuplicate(s.id) },
              {
                label: '删除状态',
                icon: Trash2,
                danger: true,
                disabled: last,
                onClick: () => onDelete(s.id),
              },
            ]}
          >
            <li className={s.id === activeId ? 'active' : ''} onClick={() => onSelect(s.id)}>
              <input
                className="inline-name"
                value={s.name}
                onChange={(e) => onRename(s.id, e.target.value)}
                onClick={(e) => e.stopPropagation()}
              />
              <div className="row-actions" onClick={(e) => e.stopPropagation()}>
                <Tip content="复制状态">
                  <button type="button" className="ghost sm icon-btn" onClick={() => onDuplicate(s.id)}>
                    <Copy size={12} />
                  </button>
                </Tip>
                <Tip content={last ? '至少保留一个状态' : '删除状态'}>
                  <button
                    type="button"
                    className="ghost sm icon-btn danger-btn"
                    disabled={last}
                    onClick={() => onDelete(s.id)}
                  >
                    <Trash2 size={12} />
                  </button>
                </Tip>
              </div>
            </li>
          </ContextMenu>
        ))}
      </ul>

      <p className="hint">播放时点其他状态可预览过渡</p>
    </div>
  );
}
