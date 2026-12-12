import type { TeleportationMethodId } from './types';

// All cues run on the same normalized clock, including the recording and audio mix.
export const ramp = (p: number, a: number, b: number) =>
  Math.min(1, Math.max(0, (p - a) / (b - a)));
export const ease = (p: number, a: number, b: number) => {
  const x = ramp(p, a, b);
  return x * x * (3 - 2 * x);
};
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const RIDE_MS = 3600;
export const CAMERA_DISTANCE = 6.8;
export const BOX_FOV = 27;
export const MODEL_EXIT = 90 / 108;
export const fit = (method: TeleportationMethodId, aspect: number, p: number) => {
  if (method === 'delorean')
    return mix(Math.min(1, aspect / 1.13), Math.max(1, aspect / 2), ease(p, 0.189, 0.355));
  if (method === 'tardis') {
    // Leave room for the box's centre of mass to move around the spiral on phones.
    const width = mix(0.836, 1.217, ease(p, 0.253, 0.437));
    return mix(Math.min(1, aspect / width), 1, ease(p, 0.534, 0.76));
  }
  return mix(Math.min(1, aspect / 0.795), 1, ease(p, 0.54, 0.776));
};

// The camera tracks around the nose and in through the raised driver's door.
// The last few centimetres are the push up to the windscreen.
export function drive(p: number) {
  const pan = ease(p, 0.071, 0.368);
  const angle = 0.56 + 1.04 * pan;
  const entry = ease(p, 0.178, 0.529);
  const seat = ease(p, 0.314, 0.532);
  const launch = ease(p, 0.711, 0.836);
  const radius = 6.28 * (1 - entry) ** 1.63;
  const yaw = 0.56 + 0.995 * pan + (Math.PI - 1.555) * seat;
  const pitch = -0.156 + 0.1 * entry - 0.387 * seat + 0.444 * launch;
  const x = 0.23 * entry + radius * Math.sin(angle);
  const y = 0.73 + 0.903 * (1 - entry) ** 1.37 - 0.066 * entry * (1 - seat) + 0.017 * launch;
  const z = -0.104 * entry + radius * Math.cos(angle) + 0.285 * launch;
  const fov = 26 + 35 * entry - 24 * launch;
  return { x, y, z, pitch, yaw, fov, speed: Math.min(88, Math.floor(89 * ease(p, 0.472, 0.681))) };
}

export function flight(p: number) {
  const lift = ease(p, 0.15, 0.392);
  const turn = ramp(p, 0.292, 0.814) ** 1.48;
  const phase = turn * 3.51 * Math.PI;
  const fade = 1 - ease(p, 0.463, 0.837);
  const radius = lift * fade;
  const tremor = Math.sin(Math.PI * ease(p, 0.092, 0.375));
  const pulse = Math.sin(Math.PI * 5.46 * p) ** 4;
  const x = 0.773 * radius * Math.sin(phase) + 0.018 * tremor * Math.sin(211 * p);
  const y =
    0.061 +
    0.193 * lift +
    0.39 * radius * (Math.cos(phase) - 1) +
    0.018 * tremor * Math.cos(233 * p) -
    0.221 * turn;
  const z = -turn * turn * 4;
  const bank =
    -0.2 * lift -
    0.42 * radius * Math.sin(phase + 0.49) -
    turn * 4.4 +
    0.023 * tremor * Math.sin(273 * p);
  const yaw = 0.72 - 0.22 * lift + turn * 7.5;
  const pitch = 0.164 - 0.28 * lift + turn * 0.93;
  const size = (0.95 + 0.058 * lift) * fade;
  return { x, y, z, pitch, bank, yaw, size, pulse };
}
export const stoneScale = (p: number) =>
  0.88 +
  1.5 * ease(p, 0.147, 0.477) +
  0.34 * ease(p, 0.478, 0.69) +
  5.37 * ramp(p, 0.648, 0.841) ** 2.52;
