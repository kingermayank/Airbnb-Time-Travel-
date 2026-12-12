import type { TeleportationMethodId } from './types';

export const ramp = (p: number, a: number, b: number) =>
  Math.min(1, Math.max(0, (p - a) / (b - a)));
export const ease = (p: number, a: number, b: number) => {
  const x = ramp(p, a, b);
  return x * x * (3 - 2 * x);
};
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export const LIFT_MS = 500;
export const CAMERA_DISTANCE = 38;
export const BOX_FOV = 4.92;
// A shared 30 Hz time base keeps the live camera, fallback sequence and foley in step.
// The car gets an extra second for the move from the instruments to the rear deck.
export const RIDES = {
  delorean: { ticks: 135, frames: 120, arrival: 0.77, settled: 0.965, tap: 0.374, overscan: 0.625 },
  tardis: { ticks: 108, frames: 90, arrival: 0.657, settled: 0.921, tap: 0.196, overscan: 1 },
  'time-stone': {
    ticks: 108,
    frames: 90,
    arrival: 0.583,
    settled: 0.823,
    tap: 0.562,
    overscan: 0.4,
  },
};
export const durationMs = (method: TeleportationMethodId) => RIDES[method].ticks * (1000 / 30);
export const modelExit = (method: TeleportationMethodId) =>
  RIDES[method].frames / RIDES[method].ticks;

export const fit = (method: TeleportationMethodId, aspect: number, p: number) => {
  if (method === 'delorean') {
    const exhaust = ease(p, 0.647, 0.759) * (1 - ease(p, 0.777, 0.842));
    const outside = Math.min(1, aspect / (1.13 + 0.37 * exhaust));
    const gauges = ease(p, 0.279, 0.367) * (1 - ease(p, 0.47, 0.527));
    const interior = Math.max(1, aspect / 2) * mix(1, Math.min(1, aspect / 0.458), gauges);
    return mix(outside, interior, ease(p, 0.117, 0.265) * (1 - ease(p, 0.596, 0.688)));
  }
  if (method === 'tardis') {
    const width = mix(0.836, 1.15, ease(p, 0.2, 0.362));
    return mix(Math.min(1, aspect / width), 1, ease(p, 0.52, 0.733));
  }
  return mix(Math.min(1, aspect / 0.795), Math.max(1, aspect / 1.48), ease(p, 0.565, 0.73));
};

// A continuous tracking shot. Enter through the driver's door, follow the
// speedometer to 88, then clear the windshield and let the car pass underneath.
export function drive(p: number) {
  const t = p / 0.712;
  const pan = ease(t, 0.102, 0.368);
  const angle = 0.56 + 1.04 * pan;
  const entry = ease(t, 0.178, 0.529);
  const seat = ease(t, 0.314, 0.532);
  const portrait = 1 - ease(t, 0.101, 0.318);
  const radius = (6.28 + 4.55 * portrait - 0.14 * Math.sin(Math.PI * pan)) * (1 - entry) ** 1.63;
  const cabinYaw = 0.56 + 0.995 * pan + (Math.PI - 1.555) * seat;
  const through = ease(p, 0.485, 0.55);
  const overhead = ease(p, 0.506, 0.605);
  const behind = ease(p, 0.523, 0.698);
  const settle = ease(p, 0.596, 0.732);
  const launch = ramp(p, 0.755, 0.894);
  const arc = ease(p, 0.531, 0.667) * (1 - ease(p, 0.765, 0.861));
  const x = 0.23 * entry + radius * Math.sin(angle) - 0.21 * through - 2.18 * arc;
  const y =
    0.73 +
    0.141 * portrait +
    0.903 * (1 - entry) ** 1.37 -
    0.066 * entry * (1 - seat) +
    0.025 * through +
    1.4 * overhead -
    1.168 * settle;
  const z =
    -0.104 * entry +
    radius * Math.cos(angle) +
    0.493 * through -
    4.067 * behind -
    0.391 * settle -
    29 * launch ** 2.35;

  // Keep the hood, roof and deck in sequence under the focal point.
  const dz = 1.06 - 1.89 * behind - z;
  const dx = -x - 0.092 * arc + 0.194 * ease(p, 0.677, 0.759) * (1 - ease(p, 0.772, 0.841));
  const pitch = mix(
    -0.156 + 0.053 * portrait + 0.1 * entry - 0.387 * seat,
    Math.atan2(0.581 - 0.069 * settle - y, Math.hypot(dx, dz)),
    through
  );
  const yaw = cabinYaw + through * Math.atan2(dx, dz);
  const fov =
    (2 * Math.atan((Math.tan((13 * Math.PI) / 180) * 6.28) / (6.28 + 4.55 * portrait)) * 180) /
      Math.PI +
    35 * entry -
    35 * behind +
    8 * launch;
  const speed = Math.min(88, Math.floor(89 * ease(p, 0.315, 0.462)));
  const ignition = ease(p, 0.658, 0.735);
  return { x, y, z, pitch, yaw, fov, speed, ignition, launch };
}

// The box stays readable for one lamp pulse, banks into a helix, then
// travels a shorter distance per turn as the orbit closes at the centre.
export function flight(p: number) {
  const lift = ease(p, 0.06, 0.248);
  const turn = ramp(p, 0.136, 0.822);
  const phase = 2 * Math.PI * (0.68 * turn + 1.77 * turn * turn);
  const radius = 0.918 * ease(p, 0.16, 0.353) * (1 - ease(p, 0.38, 0.817));
  const x = -radius * Math.sin(phase);
  const y = 0.078 + 0.16 * lift + 0.883 * radius * Math.cos(phase) - 0.276 * turn;
  const z = -3.8 * turn ** 2 + 0.44 * radius * Math.cos(phase);
  const bank = -0.18 * lift + (phase - Math.PI * 0.47) * ease(p, 0.177, 0.374);
  const yaw = 0.705 - 0.57 * lift + 0.741 * phase;
  const pitch = 0.23 - 0.28 * lift + 0.365 * Math.sin(phase) * turn + 0.621 * turn ** 2;
  const size =
    (1.004 + 0.045 * lift) * (1 - 0.34 * ease(p, 0.215, 0.424) - 0.66 * ease(p, 0.422, 0.812));
  const pulse = Math.sin(Math.PI * (3.64 * p + 1.76 * p * p)) ** 4;
  return { x, y, z, pitch, bank, yaw, size, pulse };
}

// The emerald cabochon has a 0.124 unit girdle and a 0.129 high crown.
// Travel the last few millimetres on a real lens axis for the final reveal.
export function stoneCamera(p: number) {
  const focus = ease(p, 0.143, 0.467);
  const portrait = 6.8 / (0.91 + 1.68 * focus + 0.48 * ease(p, 0.391, 0.65));
  return mix(portrait, 0.175, ease(p, 0.526, 0.835));
}

// Aperture radius in viewport diagonals. The opening is entirely inside the
// jewel until the camera is so close that its bezel is outside the viewport.
export function aperture(p: number) {
  const t = ramp(p, 0.643, 0.822);
  return 0.011 * ease(p, 0.624, 0.688) + 0.138 * t ** 2 + 0.43 * t ** 4;
}
