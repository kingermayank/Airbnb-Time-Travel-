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
export const CAMERA_DISTANCE = 38;
export const BOX_FOV = 4.92;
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
  const pan = ease(p, 0.102, 0.368);
  const angle = 0.56 + 1.04 * pan;
  const entry = ease(p, 0.178, 0.529);
  const seat = ease(p, 0.314, 0.532);
  const launch = ease(p, 0.711, 0.836);
  const portrait = 1 - ease(p, 0.101, 0.318);
  const radius = (6.28 + 4.55 * portrait - 0.14 * Math.sin(Math.PI * pan)) * (1 - entry) ** 1.63;
  const yaw = 0.56 + 0.995 * pan + (Math.PI - 1.555) * seat;
  const pitch = -0.156 + 0.053 * portrait + 0.1 * entry - 0.387 * seat + 0.444 * launch;
  const x = 0.23 * entry + radius * Math.sin(angle);
  const y =
    0.73 +
    0.141 * portrait +
    0.903 * (1 - entry) ** 1.37 -
    0.066 * entry * (1 - seat) +
    0.017 * launch;
  const z = -0.104 * entry + radius * Math.cos(angle) + 0.285 * launch;
  const fov =
    (2 * Math.atan((Math.tan((13 * Math.PI) / 180) * 6.28) / (6.28 + 4.55 * portrait)) * 180) /
      Math.PI +
    35 * entry -
    24 * launch;
  return { x, y, z, pitch, yaw, fov, speed: Math.min(88, Math.floor(89 * ease(p, 0.458, 0.67))) };
}

// Give the lettering a still beat. The beacon rises first, then the
// entire case banks into one narrowing orbit around the arrival point.
export function flight(p: number) {
  const lift = ease(p, 0.128, 0.347);
  const turn = ease(p, 0.226, 0.824) ** 1.32;
  const radius = Math.sin(Math.PI * turn);
  const phase = turn * 2.43 * Math.PI;
  const tremor = Math.sin(Math.PI * ease(p, 0.084, 0.364));
  const pulse = Math.sin(Math.PI * 5.46 * p) ** 4;
  const x = 0.675 * radius * Math.sin(phase) + 0.012 * tremor * Math.sin(211 * p);
  const y =
    0.078 +
    0.19 * lift -
    0.37 * turn +
    0.19 * radius * Math.cos(phase) +
    0.012 * tremor * Math.cos(233 * p);
  const z = -turn * turn * 3;
  const bank =
    -0.14 * lift -
    0.39 * radius * Math.sin(phase + 0.29) -
    turn ** 2 * 3.78 +
    0.018 * tremor * Math.sin(212 * p);
  const yaw = 0.705 - 0.435 * lift + turn * 7.65;
  const pitch = 0.23 - 0.237 * lift + turn * turn * 0.82;
  const size = (1.004 + 0.057 * lift - 0.023 * tremor) * (1 - ease(p, 0.442, 0.815));
  return { x, y, z, pitch, bank, yaw, size, pulse };
}
export const stoneScale = (p: number) =>
  0.91 +
  1.68 * ease(p, 0.147, 0.482) +
  0.43 * ease(p, 0.425, 0.709) +
  4.8 * ramp(p, 0.638, 0.84) ** 2.6;
