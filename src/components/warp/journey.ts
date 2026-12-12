import type { TeleportationMethodId } from './types';

// All cues run on the same normalized clock, including the recording and audio mix.
export const ramp = (p: number, a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)));
export const ease = (p: number, a: number, b: number) => {
  const x = ramp(p, a, b);
  return x * x * (3 - 2 * x);
};
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const DOCK = 0.805;
export const SPEED_LIMIT = 0.5;
export const RIDE_MS = 4100;
export const CAMERA_DISTANCE = 6.8;
export const BOX_FOV = 27;
export const boxScale = (p: number) => 0.93 + 0.29 * ease(p, 0.275, 0.5) + 4.7 * ramp(p, 0.485, 0.75) ** 2.65;
export const doorAngle = (p: number) => 1.64 * ease(p, 0.348, 0.513);
export const surge = (p: number) => ramp(p, 0.33, 0.6) ** 3;
export const stoneScale = (p: number) => 0.76 + 1.55 * ease(p, 0.16, 0.444) + 4.3 * ramp(p, 0.47, 0.735) ** 2;
// Frame the entire object in portrait. Rejoin the full-height camera
// before the cord or roof crosses the edge of the rendered film.
export function fit(method: TeleportationMethodId, aspect: number, p: number) {
  const minAspect = { delorean: 0.94, tardis: 0.65, 'time-stone': 0.59 }[method];
  const enter =
    method === 'time-stone' ? ease(p, 0.145, 0.244) : method === 'tardis' ? ease(p, 0.455, 0.579) : 0;
  return mix(Math.min(1, aspect / minAspect), 1, enter);
}
