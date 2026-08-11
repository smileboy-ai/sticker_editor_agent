import { useRef, useState } from 'react';
import { EaseCurve, formatBezier, parseBezier } from '../model/schema';
import { bezierEase } from '../runtime/engine';

/** Preset name -> control points, so presets and custom curves share one editor. */
const PRESET_POINTS: Record<string, [number, number, number, number]> = {
  linear: [0, 0, 1, 1],
  easeIn: [0.42, 0, 1, 1],
  easeOut: [0, 0, 0.58, 1],
  easeInOut: [0.42, 0, 0.58, 1],
};

const PRESETS: { label: string; value: EaseCurve; hint: string }[] = [
  { label: '线性', value: 'linear', hint: '匀速' },
  { label: '缓入', value: 'easeIn', hint: '慢起快收' },
  { label: '缓出', value: 'easeOut', hint: '快起慢收' },
  { label: '缓入缓出', value: 'easeInOut', hint: '两头慢' },
  { label: '回弹', value: formatBezier(0.34, 1.56, 0.64, 1), hint: '冲过头再回来' },
  { label: '急停', value: formatBezier(0.22, 1, 0.36, 1), hint: '猛冲后骤停' },
  { label: '蓄力', value: formatBezier(0.36, 0, 0.66, -0.56), hint: '先反向再冲出' },
  { label: '弹性', value: formatBezier(0.68, -0.6, 0.32, 1.6), hint: '两端都过冲' },
];

const SIZE = 150;
const PAD = 26;

function pointsOf(curve: EaseCurve): [number, number, number, number] {
  return parseBezier(curve) ?? PRESET_POINTS[String(curve)] ?? PRESET_POINTS.linear;
}

interface Props {
  value: EaseCurve;
  onChange: (curve: EaseCurve) => void;
}

export function EaseEditor({ value, onChange }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [dragging, setDragging] = useState<1 | 2 | null>(null);
  const [x1, y1, x2, y2] = pointsOf(value);

  // graph space: x left→right, y bottom→top
  const gx = (u: number) => PAD + u * (SIZE - PAD * 2);
  const gy = (v: number) => SIZE - PAD - v * (SIZE - PAD * 2);

  const path = (() => {
    const steps = 48;
    let d = `M ${gx(0)} ${gy(0)}`;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      d += ` L ${gx(t)} ${gy(bezierEase(t, x1, y1, x2, y2))}`;
    }
    return d;
  })();

  const startDrag = (which: 1 | 2) => (e: React.PointerEvent) => {
    e.preventDefault();
    setDragging(which);
    const svg = svgRef.current!;
    const move = (ev: PointerEvent) => {
      const r = svg.getBoundingClientRect();
      // the svg is width:100%, so map client px back into viewBox units first
      const k = r.width / SIZE || 1;
      const span = (SIZE - PAD * 2) * k;
      const u = (ev.clientX - r.left - PAD * k) / span;
      const v = (r.height - PAD * k - (ev.clientY - r.top)) / span;
      // x stays in [0,1] (time can't run backwards); y may overshoot for bounce
      const cx = Math.max(0, Math.min(1, u));
      const cy = Math.max(-1, Math.min(2, v));
      onChange(
        which === 1
          ? formatBezier(cx, cy, x2, y2)
          : formatBezier(x1, y1, cx, cy),
      );
    };
    const up = () => {
      setDragging(null);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  const isPreset = !parseBezier(value);

  return (
    <div className="ease-editor">
      <svg
        ref={svgRef}
        className="ease-graph"
        width={SIZE}
        height={SIZE}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
      >
        <rect x={gx(0)} y={gy(1)} width={SIZE - PAD * 2} height={SIZE - PAD * 2} className="ease-frame" />
        <line x1={gx(0)} y1={gy(0)} x2={gx(1)} y2={gy(1)} className="ease-diagonal" />

        <line x1={gx(0)} y1={gy(0)} x2={gx(x1)} y2={gy(y1)} className="ease-handle-line" />
        <line x1={gx(1)} y1={gy(1)} x2={gx(x2)} y2={gy(y2)} className="ease-handle-line" />

        <path d={path} className="ease-curve" />

        <circle cx={gx(0)} cy={gy(0)} r={3} className="ease-anchor" />
        <circle cx={gx(1)} cy={gy(1)} r={3} className="ease-anchor" />
        <circle
          cx={gx(x1)}
          cy={gy(y1)}
          r={6}
          className={`ease-handle${dragging === 1 ? ' dragging' : ''}`}
          onPointerDown={startDrag(1)}
        />
        <circle
          cx={gx(x2)}
          cy={gy(y2)}
          r={6}
          className={`ease-handle${dragging === 2 ? ' dragging' : ''}`}
          onPointerDown={startDrag(2)}
        />
      </svg>

      <div className="ease-side">
        <div className="ease-presets">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              className={`sm${value === p.value ? ' active-preset' : ''}`}
              title={p.hint}
              onClick={() => onChange(p.value)}
            >
              {p.label}
            </button>
          ))}
        </div>
        <code className="ease-code" title={isPreset ? '预设曲线' : '自定义贝塞尔'}>
          {isPreset ? String(value) : `${x1}, ${y1}, ${x2}, ${y2}`}
        </code>
      </div>
    </div>
  );
}
