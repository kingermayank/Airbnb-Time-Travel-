import {
  ease,
  fit,
  flight,
  launch,
  mix,
  ramp,
  stoneScale,
  BOX_FOV,
  CAMERA_DISTANCE,
} from './journey';
import type { TeleportationMethodId } from './types';

type Layer = CanvasRenderingContext2D;
type Textures = Partial<Record<'burn' | 'corona' | 'veil' | 'vortex', HTMLImageElement>>;
const effectsCache = new Map<string, HTMLImageElement>();
function load(path: string) {
  const cached = effectsCache.get(path);
  if (cached) return cached;
  const img = new Image();
  img.src = path;
  effectsCache.set(path, img);
  img.onerror = () => effectsCache.delete(path);
  void img.decode().catch(() => {});
  return img;
}
export function loadEffects(method: TeleportationMethodId): Textures {
  if (method === 'delorean') return { burn: load('/images/warp/burn.webp') };
  if (method === 'tardis') return { vortex: load('/images/warp/vortex.webp') };
  return { veil: load('/images/warp/veil.webp'), corona: load('/images/warp/corona.webp') };
}
const { sin, cos, PI, hypot, exp } = Math;
const tau = 2 * PI;
const fract = (x: number) => x - Math.floor(x);
const hash = (i: number) => fract(sin(i * 344.123 + 434.13) * 4254.42);
const bell = (p: number, c: number, r: number) => exp(-(((p - c) / r) ** 2));

// Work in CSS pixels. Only the two light buffers need a resolution cap.
function layer(el: HTMLCanvasElement, w: number, h: number) {
  const d = Math.min(window.devicePixelRatio, 1.5, 1440 / w, 1050 / h);
  const W = Math.round(w * d),
    H = Math.round(h * d);
  if (el.width !== W || el.height !== H) {
    el.width = W;
    el.height = H;
  }
  const c = el.getContext('2d');
  if (c) {
    c.setTransform(W / w, 0, 0, H / h, 0, 0);
    c.clearRect(0, 0, w, h);
  }
  return c;
}
function glow(c: Layer, x: number, y: number, w: number, h: number, col: string, a: number) {
  if (a < 0.002 || w <= 0 || h <= 0) return;
  c.save();
  c.translate(x, y);
  c.scale(w, h);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, col);
  g.addColorStop(0.32, col + '85');
  g.addColorStop(1, col + '00');
  c.globalAlpha = Math.min(1, a);
  c.fillStyle = g;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}
function texture(
  c: Layer,
  img: HTMLImageElement | undefined,
  x: number,
  y: number,
  r: number,
  angle: number,
  a: number
) {
  if (!img?.naturalWidth || a < 0.002 || r < 1) return;
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.globalAlpha = Math.min(a, 1);
  c.drawImage(img, -r, -r, 2 * r, 2 * r);
  c.restore();
}
function streak(
  c: Layer,
  x: number,
  y: number,
  dx: number,
  dy: number,
  width: number,
  color: string,
  opacity: number
) {
  c.globalAlpha = Math.min(1, Math.max(0, opacity));
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x + dx, y + dy);
  c.stroke();
  c.globalAlpha = 1;
}
function spark(c: Layer, x: number, y: number, r: number, a: number, color: string) {
  glow(c, x, y, r, r, color, a * 0.84);
  glow(c, x, y, r * 2.1, r * 0.044, color, a * 0.73);
  glow(c, x, y, r * 0.33, r * 0.33, '#ffffff', a);
}
function cover(c: Layer, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const sw = w / scale,
    sh = h / scale;
  c.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, x, y, w, h);
}
interface Shot {
  sky: Layer;
  light: Layer;
  photo: HTMLImageElement | null;
  target: DOMRect | null;
  fx: Textures;
  p: number;
  w: number;
  h: number;
  u: number;
  x: number;
  y: number;
}

// The two contact patches leave hot streaks in perspective. Stretch successive
// strips of the fire field so the grain grows towards the camera.
function tracks({ sky: c, x, y, w, h, p, fx }: Shot, start: number, slope: number) {
  if (p < 0.426 || p > 0.688) return;
  const power = ease(p, 0.426, 0.491) * (1 - ease(p, 0.594, 0.688));
  for (const side of [-1, 1]) {
    const k = side * slope;
    if (fx.burn?.naturalWidth) {
      c.save();
      c.translate(x, y);
      c.transform(1, 0, k, 1, 0, 0);
      c.globalAlpha = power;
      const top = Math.max(0, start - y),
        span = h - y - top;
      for (let j = 0; j < 36; j++) {
        const t = j / 36,
          dy = top + span * t;
        const b = 0.045 * h + dy * 0.34;
        const v = fract(2.6 * p - t * 0.69) * 0.82;
        c.drawImage(fx.burn, 0, v * 1024, 1024, 22, -b, dy, 2 * b, span / 36 + 1);
      }
      c.restore();
    }
    for (let i = 0; i < 122; i++) {
      const t = fract(hash(i) + p * (1.5 + hash(i + 78)));
      const z = mix(start - y, h - y, t * t);
      const px = x + z * (k + 0.21 * (hash(i * 7) - 0.5)),
        py = y + z * (0.99 - 0.39 * hash(i + 88) ** 4);
      streak(
        c,
        px,
        py,
        k * z * 0.032,
        z * (hash(i + 53) - 0.5) * 0.066,
        1 + hash(i + 54) * 1.6,
        '#ffae46',
        power * hash(i + 6)
      );
    }
  }
  glow(c, x, start, w * 0.29, h * 0.065, '#ff570e', 0.4 * power);
}

// Split a bolt along its own normal. Each successive kink is smaller, so
// the core stays continuous as it jumps out from the charging coils.
function bolt(c: Layer, x: number, y: number, dx: number, dy: number, seed: number, power: number) {
  const points = [
    { x, y },
    { x: x + dx, y: y + dy },
  ];
  for (let level = 0; level < 5; level++) {
    for (let i = points.length - 1; i > 0; i--) {
      const a = points[i - 1],
        b = points[i];
      const offset = (hash(seed + level * 17 + i) - 0.5) * 0.53;
      points.splice(i, 0, {
        x: (a.x + b.x) / 2 + (a.y - b.y) * offset,
        y: (a.y + b.y) / 2 + (b.x - a.x) * offset,
      });
    }
  }
  c.save();
  c.lineJoin = 'round';
  c.beginPath();
  for (const pt of points) c.lineTo(pt.x, pt.y);
  for (const [width, color, alpha] of [
    [18, '#086cff', 0.14],
    [6, '#348fff', 0.53],
    [1.45, '#d0faff', 1],
  ] as const) {
    c.strokeStyle = color;
    c.globalAlpha = alpha * power;
    c.lineWidth = width;
    c.stroke();
  }
  c.restore();
}

function highway(s: Shot) {
  const { sky: c, light: l, p, x, y, u, w, h, photo } = s;
  const { scale } = launch(p);
  const v = u * scale;
  const flare = bell(p, 0.558, 0.032);
  const distance = ease(p, 0.275, 0.429);
  const sky = c.createLinearGradient(0, 0, 0, h);
  for (const [t, color] of [
    [0, '#050c20'],
    [0.36, '#1c3357'],
    [0.48, '#805364'],
    [0.5, '#ffb488'],
    [0.507, '#455777'],
    [0.56, '#202e45'],
    [1, '#040818'],
  ] as const)
    sky.addColorStop(t, color);
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  // Haze softens successive distant ridges at the horizon.
  for (let j = 0; j < 3; j++) {
    c.beginPath();
    c.moveTo(0, y);
    for (let i = 0; i <= 128; i++) {
      const t = i / 128 - 0.5;
      const ridge =
        0.37 +
        sin(t * 23 + j * 12) * 0.16 +
        sin(t * 57 + j * 15) * 0.077 +
        hash(i + j * 128) * 0.078;
      c.lineTo((i * w) / 128, y - h * ridge * Math.abs(t) * (0.38 - j * 0.088));
    }
    c.lineTo(w, y);
    c.fillStyle = ['#53395755', '#261d38aa', '#130e22cc'][j];
    c.fill();
  }
  c.globalCompositeOperation = 'lighter';
  glow(c, x, y, w * 0.61, h * 0.31, '#ff9b65', 0.49);
  // Receding shoulder lights, reflected streaks and road grain.
  for (let i = 0; i < 350; i++) {
    const t = fract(hash(i) + p * 0.21 + Math.max(0, p - 0.29) ** 3 * 84);
    const z = h * t ** 3,
      side = i % 2 ? 1 : -1,
      k = side * (0.83 + hash(i + 49) * 6);
    const length = z * (0.019 + hash(i + 23) * 0.52) * distance;
    streak(
      c,
      x + z * k,
      y + z,
      length * k,
      length,
      0.4 + hash(i + 86) * 2.4,
      i % 3 ? '#8ec4ff' : '#fe9767',
      distance * t * 0.18
    );
    if (i < 95) {
      const lamp = z * (1.8 + hash(i + 55) * 8);
      const py = y - z * (hash(i + 203) * 1.38);
      glow(
        c,
        x + side * lamp,
        py,
        1 + h * t * 0.117,
        1 + z * 0.025,
        i % 3 ? '#ffb47b' : '#a9e3ff',
        0.55 * distance
      );
    }
  }
  for (const side of [-1, 1]) {
    streak(c, x, y, side * h * 1.01, h * 0.5, 2, '#ffa861', distance * 0.58);
    streak(c, x, y, side * h * 0.86, h * 0.5, 1, '#b1d4ff', distance * 0.37);
  }
  c.globalCompositeOperation = 'source-over';
  const ground = y + v * (0.165 + 0.045 * distance);
  const shadow = 1 - ease(p, 0.52, 0.565);
  glow(c, x, ground - 0.049 * v, 0.61 * v, 0.131 * v, '#010415', shadow);
  glow(c, x, ground - 0.043 * v, 0.45 * v, 0.084 * v, '#01020a', shadow);
  glow(c, x, ground - 0.037 * v, 0.43 * v, 0.042 * v, '#01010a', shadow);
  c.globalCompositeOperation = 'lighter';
  tracks(s, mix(ground, y, ease(p, 0.515, 0.563)), 0.75);
  const ignition = ease(p, 0.401, 0.43) * (1 - ease(p, 0.538, 0.559));
  for (const side of [-1, 1]) {
    const px = x + side * v * (0.107 + 0.022 * scale),
      py = y + v * (0.084 + 0.028 * scale);
    glow(c, px, ground, v * 0.139, v * 0.19, '#fa260c', ignition * 0.63);
    glow(l, px, py, v * 0.129, v * 0.055, '#ff1804', ignition * 0.86);
    glow(l, px, py, v * 0.24, v * 0.004, '#ff5513', ignition * 0.86);
  }
  const arc = bell(p, 0.505, 0.043) + 0.19 * bell(p, 0.436, 0.019);
  if (arc > 0.01) {
    for (let i = 0; i < 9; i++) {
      const seed = i + Math.floor(p * 66) * 87;
      const angle = hash(seed) * PI * 1.15 + PI * 0.932;
      const dx = cos(angle),
        dy = sin(angle);
      const length = h * (0.13 + 0.32 * hash(seed + 22));
      const strength = Math.min(0.9, arc * (0.21 + 0.56 * hash(seed + 189)));
      const px = x + dx * v * 0.18,
        py = y + dy * v * 0.085;
      bolt(l, px, py, dx * length, dy * length, seed, strength);
      spark(l, px, py, v * 0.144, strength * 0.64, '#559aff');
    }
  }
  glow(l, x, y, h * 0.48, h * 0.29, '#3d91ff', arc * 0.5);
  spark(l, x, y, h * 0.54, flare, '#8aeaff');
  glow(l, x, y, w, h, '#d9f7ff', flare);
  const arrival = ease(p, 0.552, 0.622);
  c.globalCompositeOperation = 'source-over';
  if (photo && arrival) {
    c.globalAlpha = arrival;
    cover(c, photo, 0, 0, w, h);
    c.globalAlpha = 1;
  }
  // Pass the last warm streak across the stationary photo, uncovering the card.
  if (p > 0.754) {
    const edge = mix(-0.33, 1.02, ease(p, 0.754, 0.949)) * w;
    const brush = c.createLinearGradient(edge, 0, edge + 0.33 * w, 0);
    brush.addColorStop(0, '#000');
    brush.addColorStop(1, '#0000');
    c.globalCompositeOperation = 'destination-out';
    c.fillStyle = brush;
    c.fillRect(0, 0, w, h);
    glow(
      l,
      edge + 0.165 * w,
      y,
      w * 0.295,
      h * 1.85,
      '#fff3d6',
      0.83 * sin(PI * ease(p, 0.754, 0.949))
    );
  }
}

// Project the actual lantern position after the box banks around its centre.
function vortex(s: Shot) {
  const { sky: c, light: l, w, h, p, u, fx, target } = s;
  const aim = target ? ease(p, 0.541, 0.689) : 0;
  const x = mix(s.x, target ? target.left + target.width / 2 : s.x, aim);
  const y = mix(s.y, target ? target.top + target.height / 2 : s.y, aim);
  const f = flight(p);
  const focal = u / (2 * Math.tan((BOX_FOV * PI) / 360));
  const stem = 0.89 * f.size * cos(f.pitch);
  const depth = CAMERA_DISTANCE - f.z - 0.89 * f.size * sin(f.pitch);
  const lampX = x + ((f.x - stem * sin(f.bank)) * focal) / depth;
  const lampY = y - ((f.y + stem * cos(f.bank)) * focal) / depth;
  const phase = ease(p, 0.12, 0.33);
  const fall = ramp(p, 0.215, 0.643);
  const spin = 0.74 * phase + fall * fall * 4.25;
  const flash = bell(p, 0.642, 0.054);
  const r = hypot(s.x, s.y);
  c.fillStyle = '#03081d';
  c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = 'lighter';
  glow(c, x, y, w * 0.67, h * 0.68, '#164588', 0.63);
  const travel = fall * fall * 1.84;
  for (let i = 0; i < 3; i++) {
    const t = fract((i + 1) / 3 + travel);
    const radius = r * (0.16 + 2.42 * t ** 2);
    texture(c, fx.vortex, x, y, radius, spin + t * 1.9, 0.64 * phase * sin(PI * t) ** 0.85);
  }
  // Dust crosses the lens faster than the clouds behind it.
  for (let i = 0; i < 270; i++) {
    const t = fract(hash(i) + fall * fall * 1.31);
    const d = r * t ** 2;
    const angle = hash(i + 99) * tau + spin * 0.84 - t * 2;
    const dx = d * cos(angle),
      dy = d * sin(angle),
      shutter = 0.009 + fall * 0.094;
    streak(
      c,
      x + dx,
      y + dy,
      (dx - dy * 0.92) * shutter,
      (dy + dx * 0.92) * shutter,
      0.42 + hash(i - 125) * 1.45,
      i % 6 ? '#a6d8ff' : '#ffd18f',
      0.78 * phase * hash(i + 29)
    );
  }
  const lamp = (f.size * focal) / depth;
  spark(
    l,
    lampX,
    lampY,
    lamp * (0.25 + 0.38 * f.pulse),
    phase * (0.29 + 0.66 * f.pulse),
    '#ffe1a3'
  );
  glow(l, x, y, r, r, '#2e95ff', f.pulse * 0.15 * phase);
  spark(c, x, y, h * (0.135 + 0.29 * fall), fall * 0.79, '#6095ff');
  spark(l, x, y, h * 0.47, flash * 0.84, '#c7ecff');
  // The tunnel mouth clears to the actual confirmation, revealing the stay
  // where the box disappeared. Feather the rim to avoid a hard circular wipe.
  if (p > 0.626) {
    const radius = 1.89 * r * ease(p, 0.626, 0.89);
    const mask = c.createRadialGradient(x, y, 0, x, y, Math.max(radius, 0.01));
    mask.addColorStop(0.72, '#000');
    mask.addColorStop(1, '#0000');
    c.globalCompositeOperation = 'destination-out';
    c.fillStyle = mask;
    c.fillRect(0, 0, w, h);
    glow(l, x, y, r * 1.5, r * 1.5, '#cde6ff', flash * 0.49);
  }
}

function dial(c: Layer, x: number, y: number, r: number, a: number, p: number) {
  c.save();
  c.translate(x, y);
  c.rotate(-p * 3.14);
  c.globalAlpha = a;
  c.strokeStyle = '#acffcd';
  c.lineWidth = 0.9;
  c.beginPath();
  for (const f of [0.78, 0.795, 1, 1.013]) {
    c.moveTo(r * f, 0);
    c.arc(0, 0, r * f, 0, tau);
  }
  for (let i = 0; i < 144; i++) {
    const t = (i * tau) / 144;
    const size = i % 12 ? (i % 3 ? 0.015 : 0.047) : 0.111;
    c.moveTo(r * cos(t), r * sin(t));
    c.lineTo(r * (1 - size) * cos(t), r * (1 - size) * sin(t));
  }
  c.stroke();
  c.rotate(7 * p);
  c.strokeStyle = '#ffdd8a';
  for (let i = 0; i < 24; i++) {
    c.rotate(tau / 24);
    c.beginPath();
    c.moveTo(0, 0.823 * r);
    c.lineTo(0.026 * r, 0.863 * r);
    c.lineTo(0, 0.91 * r);
    c.lineTo(-0.026 * r, 0.863 * r);
    c.closePath();
    if (i % 2) c.arc(0, 0.864 * r, 0.011 * r, 0, tau);
    c.stroke();
  }
  c.restore();
}

// Concentric sections of the actual destination run backwards at different
// speeds, then stop together at the crop of the booking photo.
function rewind({ sky: c, light: l, p, target, photo, x, y, h, fx }: Shot) {
  if (!target || !photo || p < 0.544) return;
  const { left, top, width: w, height: b } = target;
  if (!w || !b) return;
  const tx = left + w / 2,
    ty = top + b / 2;
  const lock = ease(p, 0.578, 0.814);
  const cx = mix(x, tx, lock),
    cy = mix(y, ty, lock);
  const radius = hypot(w, b) / 2;
  const reveal = 0.18 + 0.82 * ease(p, 0.526, 0.741);
  const a = 1 - ease(p, 0.746, 0.862);
  c.save();
  c.translate(cx, cy);
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = ease(p, 0.544, 0.628);
  c.beginPath();
  c.roundRect(-w / 2, -b / 2, w, b, w * 0.043);
  c.clip();
  const bands = 6;
  for (let i = 0; i < bands; i++) {
    const from = (i * radius) / bands,
      to = Math.min(radius * reveal, ((i + 1) * radius) / bands);
    if (to <= from) continue;
    const turn = 1 - ease(p, 0.545 + i * 0.016, 0.726 + i * 0.017);
    c.save();
    c.beginPath();
    c.arc(0, 0, to + 1, 0, tau);
    c.arc(0, 0, Math.max(0, from - 0.5), 0, tau, true);
    c.clip('evenodd');
    c.rotate(turn * (i % 2 ? 1 : -1) * (1.96 + i * 0.41));
    cover(c, photo, -w / 2, -b / 2, w, b);
    c.globalAlpha *= turn * 0.39;
    c.fillStyle = '#1cc98e';
    c.fillRect(-w / 2, -b / 2, w, b);
    c.restore();
  }
  c.restore();
  const ring = Math.min(radius * reveal, h * 0.475);
  glow(l, cx, cy, ring * 2.2, ring * 1.8, '#00ed7c', 0.28 * a);
  texture(l, fx.corona, cx, cy, ring * 1.61, -p * 4.47, a * 0.84);
  if (ring > 1) dial(l, cx, cy, ring * 1.18, 0.57 * a, p);
}
function emerald(s: Shot) {
  const { sky: c, light: l, p, u, x, y, h, w, fx } = s;
  const open = ease(p, 0.286, 0.401),
    charge = ease(p, 0.31, 0.54);
  const flash = bell(p, 0.548, 0.032),
    fade = 1 - ease(p, 0.527, 0.674);
  const r = stoneScale(p) * u * 0.16;
  const aperture = r * (0.41 + 0.3 * charge + 1.95 * ease(p, 0.496, 0.682));
  c.fillStyle = '#021918';
  c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = 'lighter';
  glow(c, x, y, w * 0.63, h * 0.78, '#016447', 0.24 + 0.39 * fade);
  texture(c, fx.veil, x, y, hypot(x, y) * 1.24, -p * 2, 0.082 + 0.145 * fade);
  const a = open * fade;
  if (a > 0.001) {
    const radius = r * 1.38;
    texture(c, fx.corona, x, y, radius * 1.69, -p * 2.21, a * 0.39);
    dial(c, x, y, radius, 0.71 * a, p);
    texture(l, fx.corona, x, y, aperture * 1.57, -p * 5.34, a * 0.87);
    texture(l, fx.corona, x, y, aperture * 1.86, p * 4.65, a * 0.62);
    glow(l, x, y, r * 0.92, r * 0.92, '#00e75b', a * 0.42);
    spark(l, x, y, aperture * 0.84, a * 0.76, '#08ff8b');
    for (let i = 0; i < 305; i++) {
      const t = fract(hash(i) - 1.24 * p);
      const d = (0.37 + t ** 2 * 1.44) * r;
      const angle = hash(i + 68) * tau - p * (1 + hash(i + 53) * 5);
      const dx = d * cos(angle),
        dy = d * sin(angle);
      streak(
        l,
        x + dx,
        y + dy,
        -dy * 0.026,
        dx * 0.026,
        0.6 + hash(i + 25) * 1.85,
        i % 3 ? '#ffdb83' : '#8dffb6',
        a * sin(t * PI) * 0.89
      );
    }
  }
  glow(l, x, y, w, h, '#34fba1', flash * 0.71);
  spark(l, x, y, h * 0.57, flash, '#50ffa6');
  rewind(s);
}
export function drawPassage(
  back: HTMLCanvasElement,
  front: HTMLCanvasElement,
  img: HTMLImageElement | null,
  method: TeleportationMethodId,
  p: number,
  anchor: HTMLElement | null,
  fx: Textures
) {
  const w = back.clientWidth,
    h = back.clientHeight;
  if (!w || !h) return;
  const sky = layer(back, w, h),
    light = layer(front, w, h);
  if (!sky || !light || p < 0.145 || p > 0.953) return;
  const u = h * fit(method, w / h, p);
  const target = p > 0.52 && anchor ? anchor.getBoundingClientRect() : null;
  const photo = img?.naturalWidth ? img : null;
  const s = { sky, light, x: w / 2, y: h / 2, w, h, u, p, fx, target, photo };
  sky.save();
  light.save();
  light.globalCompositeOperation = 'lighter';
  if (method === 'delorean') highway(s);
  else if (method === 'tardis') vortex(s);
  else emerald(s);
  sky.restore();
  light.restore();
}
