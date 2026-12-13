import type { TeleportationMethodId } from './types';

export const ramp = (p: number, a: number, b: number) =>
  Math.min(1, Math.max(0, (p - a) / (b - a)));
export const ease = (p: number, a: number, b: number) => {
  const x = ramp(p, a, b);
  return x * x * (3 - 2 * x);
};
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

// The pressed pill clears at 62% of the wipe. Catch the last 40 ms of
// drifting particles with the lift. Match the cue split in warp_foley.py.
export const WIPE_MS = 460;
export const LIFT_START_MS = 420;
export const LIFT_MS = 340;
export const INTRO_MS = LIFT_START_MS + LIFT_MS;
// Shared by the studio camera, transparent renders and checkout artwork.
export const MODEL_SCALE = 0.7;
export const CAMERA_DISTANCE = 38;
export const BOX_FOV = 4.92;
export const BEACON_Y = 1.684;
export const BEACON_FLARE = 0.1;
export const BOX_PIVOT = 0.89;
export const STONE_ASPECT = 0.795;

// The camera, transparent fallback frames and stereo mix all sample this clock.
// The last few ticks are reserved for clearing the glass over the real waitlist.
export const RIDES = {
  delorean: { ticks: 90, frames: 79, reveal: 0.705, settled: 0.936, tap: 0.222, overscan: 0.625 },
  tardis: { ticks: 90, frames: 76, reveal: 0.69, settled: 0.909, tap: 0.131, overscan: 1 },
  'time-stone': { ticks: 90, frames: 72, reveal: 0.564, settled: 0.888, tap: 0.556, overscan: 0.4 },
};
export const durationMs = (method: TeleportationMethodId) => RIDES[method].ticks * (1000 / 30);
export const modelExit = (method: TeleportationMethodId) =>
  RIDES[method].frames / RIDES[method].ticks;

function framing(method: TeleportationMethodId, aspect: number, p: number) {
  if (method === 'delorean') {
    const exhaust = ease(p, 0.49, 0.7) * (1 - ease(p, 0.748, 0.86));
    return Math.min(1, aspect / (1.13 + 0.38 * exhaust));
  }
  if (method === 'tardis') {
    const width = mix(0.836, 1.126, ease(p, 0.124, 0.313));
    return mix(Math.min(1, aspect / width), 1, ease(p, 0.64, 0.802));
  }
  return Math.min(1, aspect / STONE_ASPECT);
}

export const fit = (method: TeleportationMethodId, aspect: number, p: number) =>
  MODEL_SCALE * framing(method, aspect, p);

// Traverse one side of the body without crossing the roof or the door sweep.
// Hold a rear three-quarter view through ignition. Then the car outruns the
// trailing camera, pulling the vanishing point back to the centre.
export function drive(p: number) {
  const orbit = ease(p, 0, 0.604);
  const side = Math.sin(Math.PI * orbit);
  const rear = ease(p, 0.303, 0.651);
  const ignition = ease(p, 0.563, 0.653);
  const launch = ramp(p, 0.7, 0.886);
  const away = ease(p, 0.7, 0.865);
  const angle = 0.56 + 1.98 * orbit + (Math.PI - 2.54) * ease(p, 0.489, 0.694);
  const radius = 10.83 - 6.15 * ease(p, 0.025, 0.635);
  const x = radius * Math.sin(angle);
  const y = 1.774 + 0.413 * side - 0.209 * rear - 0.026 * ignition;
  // Align behind the vents before the chassis unloads. Ease the pull-away
  // in screen space: doubling the distance already halves the image size.
  const distance = (14 * launch ** 2) / (1 - 0.622 * launch);
  const z = radius * Math.cos(angle) - distance;
  const focusX = -0.161 * ignition * (1 - ease(p, 0.59, 0.677));
  const focusY = 0.655 - 0.171 * ease(p, 0.06, 0.33) + 0.037 * rear;
  const focusZ = -0.569 * rear;
  const yaw = Math.atan2(x - focusX, z - focusZ);
  const pitch = Math.atan2(focusY - y, Math.hypot(x - focusX, z - focusZ));
  const frameHeight =
    2.9 - 0.197 * side - 0.598 * rear - 0.115 * ignition + 0.063 * ease(p, 0.595, 0.692);
  const fov = (360 / Math.PI) * Math.atan(frameHeight / (2 * radius)) + 8 * away;
  return { x, y, z, pitch, yaw, fov, ignition, distance };
}

// The box leans into a rising turn, rolls over the top, swings closer on the
// near side and dives through its own spiral. Rotation is about the body,
// independent of the orbit, so the lamp can lead and trail it in turn.
export function flight(p: number) {
  const lift = ease(p, 0, 0.214);
  // Borrow time from the far side for the close pass. Smoothstep joins
  // preserve angular velocity at the boundaries and the total turn count.
  // Keep the pan in warp_foley.py on the same path.
  const t = ramp(p, 0.17, 0.829);
  const turn = t + 0.026 * (ease(t, 0, 0.34) - 2 * ease(t, 0.39, 0.83) + ease(t, 0.83, 1));
  const phase = 2 * Math.PI * (1.13 * turn * (1 - Math.exp(-turn * 19)) + 1.021 * turn ** 2);
  const orbit = ease(p, 0.135, 0.302);
  const near = Math.exp(-(((p - 0.573) / 0.098) ** 2));
  const dive = ease(p, 0.576, 0.829);
  const radius = orbit * (0.831 - 0.356 * ease(p, 0.311, 0.506) + 0.146 * near) * (1 - dive);
  const x = radius * Math.cos(phase - 0.85);
  const y = 0.078 + 0.165 * lift - 0.246 * orbit + radius * 0.763 * Math.sin(phase - 0.85);
  const z = -1.77 * orbit + 2.94 * near - 4.72 * dive;
  const bank = -0.17 * lift + (phase - 1.732 + 0.264 * Math.sin(phase)) * ease(p, 0.184, 0.379);
  // Spin about the box's own upright axis as it banks into the descent.
  const spin = Math.PI * ease(p, 0.18, 0.735);
  const yaw = 0.705 - 0.594 * lift + 0.632 * phase + spin;
  const pitch = 0.23 - 0.275 * lift + 0.412 * Math.sin(phase * 0.872) * orbit + 0.438 * dive;
  const size = (1.004 + 0.073 * lift - 0.573 * ease(p, 0.19, 0.464) + 0.248 * near) * (1 - dive);
  const pulse = Math.sin(Math.PI * (3.5 * p + 1.65 * p * p)) ** 4;
  return { x, y, z, pitch, bank, yaw, size, pulse };
}

export function stoneCamera(p: number) {
  const focus = ease(p, 0.121, 0.47);
  const portrait = 6.8 / (0.91 + 1.68 * focus + 0.48 * ease(p, 0.391, 0.65));
  return mix(portrait, 0.431, ease(p, 0.493, 0.839));
}

// Project the actual GLB girdle (radius .124, z .057 + .013 lift) through
// the 26 degree lens. All aperture measurements are in fitted view heights.
export function jewelRadius(p: number) {
  return 0.124 / (2 * Math.tan((13 * Math.PI) / 180) * (stoneCamera(p) - 0.07));
}

export function aperture(p: number) {
  const t = ramp(p, RIDES['time-stone'].reveal, 0.775);
  return jewelRadius(p) * (0.31 * ease(t, 0, 0.37) + 0.839 * t ** 1.86);
}

// The cutout in the stone, the edge light and the arrival page share one
// projected radius. After the camera passes the bezel, finish at the
// farthest viewport corner, including in portrait and ultrawide layouts.
export function stoneLength(n: number) {
  const height = n * 100 * MODEL_SCALE;
  return `min(${height}dvh, ${height / STONE_ASPECT}vw)`;
}

export function portalRadius(p: number) {
  if (p <= RIDES['time-stone'].reveal) return undefined;
  // Hand off from perspective to screen space without a velocity jump.
  // Decelerate the projected term to rest before the aperture clamps.
  const start = 0.7;
  const coast = ramp(p, start, 0.82);
  const lensTime = Math.min(p, start) + 0.06 * coast * (2 - coast);
  const spread = ease(p, start, 0.88);
  return `calc(${stoneLength(aperture(lensTime) * (1 - spread))} + ${72 * spread}dvmax)`;
}
