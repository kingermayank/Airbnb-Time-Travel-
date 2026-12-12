import { useLayoutEffect, useMemo, useRef } from 'react';
import { ease } from './journey';
import type { WarpOrigin } from './types';

const MARGIN = 64;
const SWEEP = 0.62;
const FEATHER = 28;

type Particle = {
  x: number;
  y: number;
  start: number;
  drift: number;
  rise: number;
  size: number;
  life: number;
};

// Sample the pressed pill once. Stable launch points keep the edge continuous
// even when the first few frames are busy setting up the WebGL scene.
function particles(width: number, height: number) {
  let seed = 73;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const points: Particle[] = [];
  const radius = height / 2;
  for (let row = 0; row < height; row += 6) {
    for (let col = 0; col < width; col += 6) {
      const x = col + 6 * random();
      const y = row + 6 * random();
      const dx = Math.max(radius - x, x - width + radius, 0);
      if (dx ** 2 + (y - radius) ** 2 > radius ** 2) continue;
      points.push({
        x,
        y,
        start: (SWEEP * (x + FEATHER * random())) / (width + FEATHER),
        drift: 12 + 48 * random(),
        rise: radius - y + 44 * random() - 12,
        size: 1.4 + random() * 2.1,
        life: 0.23 + 0.15 * random(),
      });
    }
  }
  return points;
}

// This layer sits above the glass but below the vehicle. The original control
// remains disabled in the form so the page doesn't reflow on a tap.
export function ConfirmWarpParticles({
  button,
  progress,
}: {
  button: WarpOrigin['button'];
  progress: number;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { x, y, width, height } = button.rect;
  const points = useMemo(() => particles(width, height), [width, height]);
  const w = width + MARGIN * 2;
  const h = height + MARGIN * 2;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const pixelWidth = Math.ceil(w * dpr);
  const pixelHeight = Math.ceil(h * dpr);

  useLayoutEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.scale(pixelWidth / w, pixelHeight / h);
    ctx.clearRect(0, 0, w, h);
    ctx.translate(MARGIN, MARGIN);
    ctx.fillStyle = button.background;
    if (progress < SWEEP) {
      ctx.save();
      ctx.globalAlpha = 1 - ease(progress, 0.08, SWEEP);
      ctx.beginPath();
      ctx.roundRect(0, 0, width, height, height / 2);
      ctx.fill();
      ctx.globalAlpha = 1 - ease(progress, 0, 0.17);
      ctx.fillStyle = button.color;
      ctx.font = button.font;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(button.label, width / 2, height / 2);

      const edge = ((width + FEATHER) * progress) / SWEEP;
      const dissolve = ctx.createLinearGradient(edge - FEATHER, 0, edge, 0);
      dissolve.addColorStop(0, 'transparent');
      dissolve.addColorStop(1, 'black');
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'destination-in';
      ctx.fillStyle = dissolve;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }

    for (const point of points) {
      const t = (progress - point.start) / point.life;
      if (t < 0 || t >= 1) continue;
      const distance = t * (2 - t);
      ctx.globalAlpha = (1 - t * t) * (1 - (0.56 * point.start) / SWEEP);
      ctx.beginPath();
      ctx.arc(
        point.x + point.drift * distance,
        point.y - point.rise * distance,
        point.size * (1 - t),
        0,
        2 * Math.PI
      );
      ctx.fill();
    }
    ctx.restore();
  }, [button, h, height, pixelHeight, pixelWidth, points, progress, w, width]);

  return (
    <canvas
      ref={canvas}
      aria-hidden
      className="warp-particles"
      width={pixelWidth}
      height={pixelHeight}
      style={{
        position: 'absolute',
        pointerEvents: 'none',
        left: x - MARGIN,
        top: y - MARGIN,
        width: w,
        height: h,
      }}
    />
  );
}
