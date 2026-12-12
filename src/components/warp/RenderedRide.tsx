import { useLayoutEffect, useRef } from 'react';
import { fit, RIDE_MS } from './journey';
import type { TeleportationMethodId } from './types';

// Three 30-frame sheets per ride, transparent renders of the articulated
// GLB at 30 fps with the same camera and studio as the live canvas.
export function RenderedRide({
  sheets,
  method,
  p,
}: {
  sheets: HTMLImageElement[];
  method: TeleportationMethodId;
  p: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const frame = Math.min(89, Math.round(p * RIDE_MS * 0.03));
  useLayoutEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx || !canvas) return;
    const { clientWidth: w, clientHeight: h } = canvas;
    const scale = Math.min(1, 900 / h);
    const width = Math.round(w * scale),
      height = Math.round(h * scale);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const source = sheets[Math.floor(frame / 30)];
    const columns = method === 'delorean' ? 5 : 6;
    const sw = source.naturalWidth / columns,
      sh = source.naturalHeight / (30 / columns);
    // The pendant sheets include the upper cord outside the landscape crop.
    const overscan = method === 'time-stone' ? 0.48 : 1;
    const dh = (height / overscan) * fit(method, w / h, frame / (RIDE_MS * 0.03)),
      dw = (dh * sw) / sh;
    ctx.clearRect(0, 0, width, height);
    // Inset the sampling rectangle to avoid bleeding adjacent cells.
    ctx.drawImage(
      source,
      (frame % columns) * sw + 1,
      Math.floor((frame % 30) / columns) * sh + 1,
      sw - 2,
      sh - 2,
      (width - dw) / 2,
      (height - dh) / 2,
      dw,
      dh
    );
  }, [sheets, method, frame]);
  return <canvas className="ride-film" ref={ref} aria-hidden />;
}
