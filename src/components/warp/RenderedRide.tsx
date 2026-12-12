import { useLayoutEffect, useRef } from 'react';
import { fit, RIDES } from './journey';
import type { Film } from './rideAssets';
import type { TeleportationMethodId } from './types';

// Transparent renders of the articulated GLB at 30 fps. Apply the same
// responsive camera crop as WebGL, then restore the frame's trimmed margins.
export function RenderedRide({
  film,
  method,
  p,
}: {
  film: Film;
  method: TeleportationMethodId;
  p: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { ticks, frames, overscan } = RIDES[method];
  const frame = Math.min(frames - 1, Math.round(p * ticks));
  useLayoutEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx || !canvas) return;
    let cancelled = false;
    void film
      .frame(frame)
      .then(({ image, x, y }) => {
        if (cancelled) return;
        const { clientWidth: w, clientHeight: h } = canvas;
        // Use the phone's extra pixels for fine detail on the signs and rings.
        // Cap the backing store at two megapixels and the source resolution.
        const scale = Math.min(
          window.devicePixelRatio || 1,
          2,
          Math.sqrt(2_000_000 / (w * h)),
          (film.height * overscan) / (h * fit(method, w / h, 0))
        );
        const width = Math.round(w * scale),
          height = Math.round(h * scale);
        if (canvas.width !== width || canvas.height !== height) {
          canvas.width = width;
          canvas.height = height;
        }
        const zoom = (height * fit(method, w / h, frame / ticks)) / (film.height * overscan);
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(
          image,
          width / 2 + (x - film.width / 2) * zoom,
          height / 2 + (y - film.height / 2) * zoom,
          image.width * zoom,
          image.height * zoom
        );
      })
      .catch(() => {
        /* Keep the previous frame if one image fails to decode. */
      });
    return () => {
      cancelled = true;
    };
  }, [film, method, frame, ticks, overscan]);
  return <canvas className="ride-film" ref={ref} aria-hidden />;
}
