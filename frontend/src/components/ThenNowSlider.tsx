import { useCallback, useRef, useState } from 'react';
import type { Pair } from '../types';

interface ThenNowSliderProps {
  pair: Pair;
  large?: boolean;
}

/**
 * Draggable then/now comparison slider. The "now" photo is the base
 * layer; the "then" photo is clipped to the left of the handle.
 * Dragging works with pointer events and with the range input below
 * (keyboard accessible).
 */
export default function ThenNowSlider({ pair, large }: ThenNowSliderProps) {
  const [position, setPosition] = useState(50);
  const containerRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  const updateFromClientX = useCallback((clientX: number) => {
    const el = containerRef.current;
    if (!el) {
      return;
    }
    const rect = el.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPosition(Math.min(100, Math.max(0, pct)));
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingRef.current) {
      updateFromClientX(e.clientX);
    }
  };

  const handlePointerUp = () => {
    draggingRef.current = false;
  };

  return (
    <div className={`slider ${large ? 'slider-large' : ''}`}>
      <div
        className="slider-frame"
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        role="group"
        aria-label={`Compare ${pair.title}: ${pair.oldYear} on the left, ${pair.newYear} on the right`}
      >
        <img
          className="slider-img slider-img-now"
          src={pair.nowPhotoUrl}
          alt={`${pair.place} in ${pair.newYear}`}
          draggable={false}
        />
        <img
          className="slider-img slider-img-then"
          src={pair.thenPhotoUrl}
          alt={`${pair.place} in ${pair.oldYear}`}
          draggable={false}
          style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
        />
        <span className="slider-tag slider-tag-then">
          Then · {pair.oldYear}
        </span>
        <span className="slider-tag slider-tag-now">Now · {pair.newYear}</span>
        <div className="slider-handle" style={{ left: `${position}%` }}>
          <span className="slider-handle-line" />
          <span className="slider-handle-knob" aria-hidden="true">
            ↔
          </span>
        </div>
      </div>
      <input
        className="slider-range"
        type="range"
        min={0}
        max={100}
        value={position}
        onChange={(e) => setPosition(Number(e.target.value))}
        aria-label={`Drag to compare ${pair.oldYear} and ${pair.newYear}`}
      />
    </div>
  );
}
