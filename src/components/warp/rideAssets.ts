import { useGLTF } from '@react-three/drei';
import { VEHICLE_MODEL_PATHS, type TeleportationMethodId } from './types';

export function preloadRide(method: TeleportationMethodId) {
  if (hasAcceleration()) useGLTF.preload(VEHICLE_MODEL_PATHS[method]);
  else {
    // Warm compressed files without keeping decoded sheets for unselected rides.
    for (let index = 0; index < 3; index++) requestSheet(method, index);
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

function requestSheet(method: TeleportationMethodId, index: number) {
  const image = new Image();
  image.src = '/models/frames/' + method + '-' + index + '.webp';
  return image;
}

export async function loadFrames(method: TeleportationMethodId) {
  return Promise.all(
    [0, 1, 2].map(async index => {
      const image = requestSheet(method, index);
      await image.decode();
      return image;
    })
  );
}
