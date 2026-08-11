import { useEffect, useRef, useState } from 'react';
import * as Popover from '@radix-ui/react-popover';
import { Check, RotateCcw, Sparkles, Wand2, X } from 'lucide-react';
import {
  BROW_LABELS,
  BrowKind,
  DEFAULT_RECIPE,
  EXTRA_LABELS,
  EYE_LABELS,
  EYE_STYLE_LABELS,
  EyeStyleName,
  ExtraKind,
  EyeKind,
  MOTION_LABELS,
  MOUTH_LABELS,
  MotionKind,
  MouthKind,
  Recipe,
  TEMPO_LABELS,
  TempoKind,
} from '../model/compose';
import { Tip } from '../ui/Tooltip';

interface Props {
  /** live preview — called on every change while the panel is open */
  onPreview: (recipe: Recipe) => void;
  /** keep the previewed result */
  onApply: (recipe: Recipe) => void;
  /** restore whatever was there before the panel opened */
  onCancel: () => void;
  /** append the previewed result as an extra state instead of replacing */
  onAddAsState: (recipe: Recipe) => void;
}

function Row<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Record<T, string>;
  onChange: (v: T) => void;
}) {
  return (
    <label className="composer-row">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value as T)}>
        {(Object.keys(options) as T[]).map((k) => (
          <option key={k} value={k}>
            {options[k]}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Composer({ onPreview, onApply, onCancel, onAddAsState }: Props) {
  const [open, setOpen] = useState(false);
  const [recipe, setRecipe] = useState<Recipe>(DEFAULT_RECIPE);
  const openRef = useRef(false);

  // push a preview whenever the recipe changes while open
  useEffect(() => {
    if (!open) return;
    onPreview(recipe);
    // onPreview identity changes every render in App; depending on it would loop
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recipe, open]);

  const set = <K extends keyof Recipe>(key: K, value: Recipe[K]) =>
    setRecipe((r) => ({ ...r, [key]: value }));

  const close = (keep: boolean) => {
    setOpen(false);
    openRef.current = false;
    if (!keep) onCancel();
  };

  return (
    <Popover.Root
      open={open}
      onOpenChange={(o) => {
        if (o) {
          setOpen(true);
          openRef.current = true;
        } else {
          // dismissing via Esc / outside click discards the preview
          close(false);
        }
      }}
    >
      <Popover.Trigger asChild>
        <button type="button" className={`toggle-chip${open ? ' on' : ''}`}>
          <Wand2 size={12} />
          组合器
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content className="composer-pop" sideOffset={8} align="start" collisionPadding={8}>
          <div className="composer-head">
            <span className="composer-title">
              <Sparkles size={12} />
              表情组合器
            </span>
            <button type="button" className="ghost sm icon-btn" onClick={() => close(false)} title="取消">
              <X size={13} />
            </button>
          </div>

          <p className="composer-hint">改任意一项，画布立即预览。取消则恢复原样。</p>

          <Row label="眼型" value={recipe.eye} options={EYE_LABELS} onChange={(v: EyeKind) => set('eye', v)} />
          <Row
            label="眼睛构造"
            value={recipe.eyeStyle}
            options={EYE_STYLE_LABELS}
            onChange={(v: EyeStyleName) => set('eyeStyle', v)}
          />
          <Row label="眉毛" value={recipe.brow} options={BROW_LABELS} onChange={(v: BrowKind) => set('brow', v)} />
          <Row label="嘴" value={recipe.mouth} options={MOUTH_LABELS} onChange={(v: MouthKind) => set('mouth', v)} />
          <Row label="附加" value={recipe.extra} options={EXTRA_LABELS} onChange={(v: ExtraKind) => set('extra', v)} />
          <Row
            label="动作"
            value={recipe.motion}
            options={MOTION_LABELS}
            onChange={(v: MotionKind) => set('motion', v)}
          />
          <Row label="节奏" value={recipe.tempo} options={TEMPO_LABELS} onChange={(v: TempoKind) => set('tempo', v)} />

          <label className="composer-row">
            <span>强度</span>
            <div className="composer-slider">
              <input
                type="range"
                min={1}
                max={5}
                step={1}
                value={recipe.intensity}
                onChange={(e) => set('intensity', Number(e.target.value))}
              />
              <span className="val-readout">{recipe.intensity}</span>
            </div>
          </label>

          <label className="check-row composer-check">
            <input type="checkbox" checked={recipe.pupils} onChange={(e) => set('pupils', e.target.checked)} />
            瞳孔 + 高光（星星/爱心/闭眼时自动省略）
          </label>

          <div className="composer-actions">
            <Tip content="恢复默认配方" side="top">
              <button type="button" className="ghost icon-btn" onClick={() => setRecipe(DEFAULT_RECIPE)}>
                <RotateCcw size={13} />
              </button>
            </Tip>
            <button type="button" onClick={() => onAddAsState(recipe)}>
              添加为新状态
            </button>
            <button
              type="button"
              className="primary"
              onClick={() => {
                onApply(recipe);
                close(true);
              }}
            >
              <Check size={13} />
              替换当前状态
            </button>
          </div>

          <Popover.Arrow className="pop-arrow" width={10} height={5} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
