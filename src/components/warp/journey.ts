import type { TeleportationMethodId } from './types';

// All cues run on the same normalized clock, including the recording and audio mix.
export const ramp = (p: number, a: number, b: number) =>
  Math.min(1, Math.max(0, (p - a) / (b - a)));
export const ease = (p: number, a: number, b: number) => {
  const x = ramp(p, a, b);
  return x * x * (3 - 2 * x);
};
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const RIDE_MS = 4800;
export const CAMERA_DISTANCE = 6.8;
export const BOX_FOV = 27;

export const fit = (method: TeleportationMethodId, aspect: number, p: number) => {
  const width = { delorean: 1.34, tardis: 0.97, 'time-stone': 0.66 }[method];
  const enter = Math.min(1, aspect / width);
  if (method === 'delorean') return mix(enter, 1, ease(p, 0.388, 0.51));
  if (method === 'tardis') return mix(enter, 1, ease(p, 0.433, 0.562));
  return mix(Math.min(enter, aspect / 0.81), 1, ease(p, 0.415, 0.56));
};

export const stoneScale = (p: number) =>
  0.84 + 1.63 * ease(p, 0.126, 0.352) + 1.75 * ease(p, 0.41, 0.62);
export function launch(p: number) {
  const arc = ease(p, 0.211, 0.435);
  const angle = -0.54 - 0.15 * ease(p, 0, 0.21) - (Math.PI - 0.69) * arc;
  const run = ramp(p, 0.414, 0.604) ** 2.36;
  const size = 1.06 + 0.34 * ease(p, 0.193, 0.32) + 0.237 * ease(p, 0.318, 0.425);
  const scale = size / (1 + run * 12);
  const y = -(0.48 - 0.06 * ease(p, 0.306, 0.422)) * scale + 0.08 * (1 - ease(p, 0, 0.154));
  const load =
    0.045 * Math.exp(-(((p - 0.223) / 0.022) ** 2)) +
    0.04 * Math.sin(Math.PI * ease(p, 0.39, 0.48));
  return { angle, run, scale, y, load };
}
export function flight(p: number) {
  const lift = ease(p, 0.085, 0.294);
  const spin = ramp(p, 0.173, 0.626) ** 1.45;
  const phase = spin * Math.PI * 3.52 + 0.37;
  const shake = Math.sin(Math.PI * ease(p, 0.119, 0.377));
  const pulse = Math.sin(Math.PI * 6.85 * p) ** 4;
  const radius = lift * (1 - ease(p, 0.32, 0.59));
  const x = 0.83 * Math.sin(phase) * radius + shake * 0.013 * Math.sin(247 * p);
  const y =
    0.53 * Math.cos(phase) * radius + 0.048 - 0.02 * lift + shake * 0.015 * Math.cos(220 * p);
  const z = -spin * spin * 6;
  const pitch = 0.18 + spin * 1.29 - 0.29 * lift;
  const bank =
    -0.21 * lift -
    0.46 * radius * Math.sin(phase + 1) -
    spin * 3.4 +
    shake * 0.028 * Math.sin(p * 271);
  const yaw = 0.72 - 0.57 * lift + spin * 6.85;
  const size = 1.02 + 0.1 * lift - ease(p, 0.37, 0.608) * 1.108;
  return { x, y, z, pitch, yaw, bank, size, pulse };
}
