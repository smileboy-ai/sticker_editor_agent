import * as Popover from '@radix-ui/react-popover';
import { HexColorInput, HexColorPicker } from 'react-colorful';

/** Mirrors the export pipeline in export/oledGif.ts — keep in sync. */
const OLED_THRESHOLD = 128;

const PRESETS = [
  '#ffffff',
  '#c8c8c8',
  '#8a8a8a',
  '#4a4a4a',
  '#000000',
  '#5b7cfa',
  '#4ec98a',
  '#e0a94a',
  '#f0616d',
  '#b06cf5',
];

function luma(hex: string) {
  const h = hex.replace('#', '');
  const n = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const v = parseInt(n, 16);
  if (Number.isNaN(v)) return 0;
  return 0.299 * ((v >> 16) & 255) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255);
}

interface Props {
  value: string;
  onChange: (hex: string) => void;
}

export function ColorField({ value, onChange }: Props) {
  const l = luma(value);
  const lit = l >= OLED_THRESHOLD;
  const margin = Math.abs(l - OLED_THRESHOLD);

  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button type="button" className="color-trigger">
          <span className="color-swatch" style={{ background: value }} />
          <span className="color-hex">{value.toUpperCase()}</span>
          <span className={`oled-chip ${lit ? 'lit' : 'dark'}`}>{lit ? '亮' : '灭'}</span>
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content className="color-pop" sideOffset={6} align="end" collisionPadding={8}>
          <HexColorPicker color={value} onChange={onChange} />

          <div className="color-pop-row">
            <HexColorInput className="hex-input" color={value} onChange={onChange} prefixed />
            <span className={`oled-chip ${lit ? 'lit' : 'dark'}`}>OLED {lit ? '亮' : '灭'}</span>
          </div>

          <div className="oled-meter" title={`亮度 ${l.toFixed(0)} / 阈值 ${OLED_THRESHOLD}`}>
            <div className="oled-meter-fill" style={{ width: `${(l / 255) * 100}%` }} />
            <div className="oled-meter-mark" style={{ left: `${(OLED_THRESHOLD / 255) * 100}%` }} />
          </div>
          <p className="oled-hint">
            亮度 {l.toFixed(0)} · 阈值 {OLED_THRESHOLD}
            {margin < 12 && <strong className="warn-text"> · 贴近阈值，导出结果不稳定</strong>}
          </p>

          <div className="color-presets">
            {PRESETS.map((c) => (
              <button
                key={c}
                type="button"
                className={`preset-swatch${c === value.toLowerCase() ? ' active' : ''}`}
                style={{ background: c }}
                title={c.toUpperCase()}
                onClick={() => onChange(c)}
              />
            ))}
          </div>

          <Popover.Arrow className="pop-arrow" width={10} height={5} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
