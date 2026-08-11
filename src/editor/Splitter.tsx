import { useCallback, useRef } from 'react';

interface Props {
  direction?: 'horizontal' | 'vertical';
  onDrag: (delta: number) => void;
}

/** 可拖动的板块分隔条 */
export function Splitter({ direction = 'horizontal', onDrag }: Props) {
  const last = useRef(0);

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      const el = e.currentTarget;
      el.setPointerCapture(e.pointerId);
      last.current = direction === 'horizontal' ? e.clientX : e.clientY;
      document.body.classList.add(direction === 'horizontal' ? 'col-resizing' : 'row-resizing');

      const onMove = (ev: PointerEvent) => {
        const pos = direction === 'horizontal' ? ev.clientX : ev.clientY;
        const delta = pos - last.current;
        last.current = pos;
        if (delta !== 0) onDrag(delta);
      };
      const onUp = () => {
        el.releasePointerCapture(e.pointerId);
        document.body.classList.remove('col-resizing', 'row-resizing');
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    },
    [direction, onDrag],
  );

  return (
    <div
      className={`splitter splitter-${direction === 'horizontal' ? 'col' : 'row'}`}
      onPointerDown={onPointerDown}
      role="separator"
      aria-orientation={direction}
    />
  );
}
