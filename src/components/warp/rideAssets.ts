import { lazy, memo } from 'react';
import { preloadWarpAudio } from '../../lib/warp-audio';
import { RIDES } from './journey';
import type { TeleportationMethodId } from './types';

const loadCanvas = () => import('./VehicleCanvas');
// Per-frame transforms are read from stateRef by useFrame. The DOM overlay
// can move independently without reconfiguring the GL renderer on every tick.
export const VehicleCanvas = memo(lazy(loadCanvas));

export const posterUrl = (method: TeleportationMethodId) => '/models/posters/' + method + '.webp';

export function preloadRide(method: TeleportationMethodId) {
  preloadWarpAudio(method);
  const poster = new Image();
  poster.src = posterUrl(method);
  void poster.decode().catch(() => {});
  const preloadFilm = () => requestFilm(method).catch(() => {});
  if (hasAcceleration()) {
    void loadCanvas()
      .then(module => module.default.preload(method))
      .catch(preloadFilm);
  } else {
    void preloadFilm();
  }
}

let accelerated: boolean | undefined;

// Avoid running a real-time scene on a CPU rasterizer. Probe once, release
// immediately, and keep the same camera path and clock in either mode.
export function hasAcceleration() {
  if (accelerated !== undefined) return accelerated;
  try {
    const gl = document
      .createElement('canvas')
      .getContext('webgl2', { failIfMajorPerformanceCaveat: true });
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

// Keep only the compressed bytes between checkouts. Each sequence contains a
// length-prefixed JSON index and independent, tightly cropped WebPs (bake.py).
const compressed = new Map<TeleportationMethodId, Promise<Blob>>();
function requestFilm(method: TeleportationMethodId) {
  let pending = compressed.get(method);
  if (!pending) {
    pending = fetch('/models/frames/' + method + '.bin')
      .then(response => {
        if (!response.ok) throw new Error('Unavailable warp sequence');
        return response.blob();
      })
      .catch(error => {
        compressed.delete(method);
        throw error;
      });
    compressed.set(method, pending);
  }
  return pending;
}

interface FrameIndex {
  width: number;
  height: number;
  frames: [x: number, y: number, offset: number, length: number][];
}

export type Film = Awaited<ReturnType<typeof loadFrames>>;

export async function loadFrames(method: TeleportationMethodId) {
  const file = await requestFilm(method);
  const size = new DataView(await file.slice(0, 4).arrayBuffer()).getUint32(0, true);
  const first = 4 + size;
  const { width, height, frames }: FrameIndex = JSON.parse(await file.slice(4, first).text());
  if (frames.length !== RIDES[method].frames || first >= file.size) {
    throw new Error('Invalid warp sequence');
  }
  // A short rolling window avoids decoding a full ride or uploading a large
  // sprite sheet on a single animation frame. Release skipped frames too.
  const queue = new Map<number, Promise<ImageBitmap>>();
  // A maximum of six megapixels (~23 MiB) even for the tall phone crop.
  const ahead = Math.min(8, Math.max(1, Math.floor(6_000_000 / (width * height))));
  function prime(index: number) {
    for (const [id, bitmap] of queue) {
      if (id >= index) continue;
      void bitmap.then(
        image => image.close(),
        () => {}
      );
      queue.delete(id);
    }
    const end = Math.min(frames.length, index + ahead);
    for (let id = index; id < end; id++) {
      if (queue.has(id)) continue;
      const [, , offset, bytes] = frames[id];
      const chunk = file.slice(first + offset, first + offset + bytes, 'image/webp');
      const bitmap = createImageBitmap(chunk);
      void bitmap.catch(() => {});
      queue.set(id, bitmap);
    }
  }
  const dispose = () => prime(frames.length);
  prime(0);
  try {
    await Promise.all(queue.values());
  } catch (error) {
    dispose();
    throw error;
  }
  return {
    width,
    height,
    dispose,
    async frame(index: number) {
      prime(index);
      const [x, y] = frames[index];
      return { image: await queue.get(index)!, x, y };
    },
  };
}
