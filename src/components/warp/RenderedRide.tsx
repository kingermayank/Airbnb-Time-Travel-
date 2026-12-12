import { useLayoutEffect, useRef } from 'react';
import { fit, RIDE_MS, ease } from './journey';
import type { TeleportationMethodId } from './types';

let accelerated: boolean | undefined;

// Avoid running a real-time scene on a CPU rasterizer. Probe once, release
// immediately, and keep the same clock and photo passage in either mode.
export function hasAcceleration() {
  if (accelerated !== undefined) return accelerated;
  try {
    const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
    if (!gl) return (accelerated = false);
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const name = gl.getParameter(info?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER);
    accelerated = !/swiftshader|llvmpipe|software rasterizer/i.test(name);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return accelerated;
  } catch {
    return (accelerated = false);
  }
}

export async function loadFrames(method: TeleportationMethodId) {
  return Promise.all(
    [0, 1, 2].map(async index => {
      const image = new Image();
      image.src = '/models/frames/' + method + '-' + index + '.webp';
      await image.decode();
      return image;
    })
  );
}

// Three 6 × 5 sheets per ride, transparent renders of the articulated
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
    const sw = source.naturalWidth / 6,
      sh = source.naturalHeight / 5;
    const dh = height * fit(method, w / h, frame / (RIDE_MS * 0.03)),
      dw = (dh * sw) / sh;
    ctx.clearRect(0, 0, width, height);
    // Inset the sampling rectangle to avoid bleeding adjacent cells.
    ctx.drawImage(
      source,
      (frame % 6) * sw + 1,
      Math.floor((frame % 30) / 6) * sh + 1,
      sw - 2,
      sh - 2,
      (width - dw) / 2,
      (height - dh) / 2,
      dw,
      dh
    );
  }, [sheets, method, frame]);
  return (
    <canvas
      className="ride-film"
      ref={ref}
      aria-hidden
      style={{ opacity: method === 'delorean' ? 1 - ease(p, 0.512, 0.566) : 1 }}
    />
  );
}
