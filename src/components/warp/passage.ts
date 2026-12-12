import {
  BOX_FOV,
  CAMERA_DISTANCE,
  boxScale,
  DOCK,
  doorAngle,
  ease,
  fit,
  mix,
  ramp,
  stoneScale,
} from './journey';
import type { TeleportationMethodId } from './types';

type Pen = CanvasRenderingContext2D;
const tau = Math.PI * 2;
function line(c: Pen, x: number, y: number, u: number, v: number, width: number, color: string) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(u, v);
  c.stroke();
}
function frame(c: Pen, w: number, h: number, r: number) {
  c.beginPath();
  if (c.roundRect) c.roundRect(-w / 2, -h / 2, w, h, Math.min(r, w / 2, h / 2));
  else c.rect(-w / 2, -h / 2, w, h);
}

// The vanishing point stays fixed as the two streaks sweep underneath us.
function tracks(c: Pen, p: number, w: number, h: number) {
  const run = ease(p, 0.44, 0.57);
  const sweep = ease(p, 0.475, 0.577);
  c.save();
  // Light spills from the wheels a beat before the rails form.
  const heat = ease(p, 0.335, 0.49) * (1 - ease(p, 0.56, 0.655));
  const light = c.createRadialGradient(0, 0, 0, 0, 0, h * 0.45);
  light.addColorStop(0, '#ffa43f');
  light.addColorStop(1, '#ff943300');
  c.save();
  c.globalAlpha = 0.55 * heat;
  c.translate(0, h * 0.17);
  c.scale(1, 0.24);
  c.fillStyle = light;
  c.fillRect(-h, -h, 2 * h, 2 * h);
  c.restore();
  c.globalAlpha = run * (1 - ease(p, 0.61, 0.725));
  c.lineCap = 'round';
  for (const side of [-1, 1]) {
    const x = side * Math.min(h, w * 0.84) * 0.16;
    const endX = mix(-w * 0.95, side * w * 0.43, sweep);
    const endY = mix(h * 0.28, h * 0.69, sweep);
    for (let i = 0; i < 19; i++) {
      const core = i === 0;
      const phase = (p * 4 + i * 0.381) % 1;
      const t = core ? 0 : phase * 0.88;
      const dx = core ? 0 : Math.sin(i * 71) * h * 0.042;
      const dy = core ? 0 : Math.cos(i * 67) * Math.min(w, h) * 0.017;
      const rail = (width: number, color: string) => {
        line(
          c,
          mix(x, endX, t) + dx,
          mix(0.035 * Math.min(w, h), endY, t) + dy,
          mix(x, endX, core ? 1 : t + 0.12) + dx,
          mix(0.035 * Math.min(w, h), endY, core ? 1 : t + 0.12) + dy,
          width,
          color
        );
      };
      if (core) {
        rail(h * 0.055, '#ff88351f');
        rail(h * 0.028, '#ff8f3659');
        rail(h * 0.012, '#ff993d');
        rail(h * 0.005, '#ffffda');
      } else rail(0.7 + (i % 3), i % 2 ? '#ffb44c' : '#f87c38ad');
    }
  }
  c.restore();
}

function clockwork(c: Pen, p: number, r: number, unit: number) {
  c.save();
  c.globalAlpha = ease(p, 0.32, 0.48) * (1 - ease(p, 0.625, 0.72));
  c.lineCap = 'round';
  for (let j = 0; j < 3; j++) {
    c.save();
    const radius = r + unit * (0.026 + j * 0.038);
    c.rotate((j === 1 ? 1 : -1) * (ease(p, 0.3, 0.7) * 3.52 + j * 0.9));
    c.strokeStyle = ['#f4b963', '#0b805b', '#68deb4'][j];
    c.lineWidth = unit * (j === 1 ? 0.003 : 0.002);
    for (let k = 0; k < 4; k++) {
      c.beginPath();
      c.arc(0, 0, radius, (k * tau) / 4, (k * tau) / 4 + 1.39);
      c.stroke();
    }
    if (j === 1)
      for (let i = 0; i < 60; i++) {
        c.rotate(tau / 60);
        line(
          c,
          radius + 0.006 * unit,
          0,
          radius + unit * (i % 5 ? 0.012 : 0.022),
          0,
          i % 5 ? 1 : 2,
          i % 5 ? '#138363' : '#bf8739'
        );
      }
    c.restore();
  }
  c.restore();
}

function vortex(c: Pen, p: number, w: number, h: number, unit: number, turn: number) {
  c.save();
  c.globalAlpha = ease(p, 0.445, 0.523) * (1 - ease(p, 0.642, 0.734));
  for (let i = 8; i >= 1; i--) {
    const depth = i / 8;
    const z = 1 + depth * 1.15;
    c.save();
    c.rotate(turn + depth * ease(p, 0.49, 0.662) * 1.36);
    frame(c, w * z, h * z, unit * (0.02 + 0.09 * depth));
    const glaze = c.createLinearGradient(-w * 0.5, -h * 0.5, w * 0.5, h * 0.5);
    glaze.addColorStop(0, '#73c2fb');
    glaze.addColorStop(0.34, '#1e518d');
    glaze.addColorStop(0.74, '#2b559b');
    glaze.addColorStop(1, '#96dfff');
    c.fillStyle = glaze;
    c.fill();
    c.lineWidth = unit * (i % 3 ? 0.002 : 0.004);
    c.strokeStyle = i % 3 ? '#9edfff' : '#ffe09d';
    c.stroke();
    c.restore();
  }
  c.restore();
}

// A single crop, drawn all the way through to the measured card bounds.
// Drawing a remote photo needs no WebGL texture access or canvas readback.
export function drawPassage(
  canvas: HTMLCanvasElement,
  photo: HTMLImageElement | null,
  method: TeleportationMethodId,
  p: number,
  target: HTMLElement | null,
  bg: string
) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  const dpr = Math.min(devicePixelRatio, 2, 2048 / Math.max(w, h));
  const c = canvas.getContext('2d');
  if (!c || !w || !h) return;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, w, h);
  if (p < 0.31) return;
  const unit = h * fit(method, w / h, p);
  const stone = method === 'time-stone',
    box = method === 'tardis';
  const bounds = p >= DOCK ? target?.getBoundingClientRect() : null;
  const rect = bounds && bounds.width > 0 && bounds.bottom > 0 && bounds.top < h ? bounds : null;
  const dock = ease(p, DOCK, 0.988);
  const tx = rect ? rect.left + rect.width / 2 : w / 2,
    ty = rect ? rect.top + rect.height / 2 : h / 2;
  c.translate(mix(w / 2, tx, dock), mix(h / 2, ty, dock));
  const dive = ramp(p, 0.525, 0.735) ** (stone ? 2.2 : box ? 2.48 : 2.87);
  let width = w,
    height = h,
    radius = 0,
    turn = 0,
    alpha = 1;
  if (stone) {
    const jewel = stoneScale(p) * unit * 0.042;
    const r = mix(jewel * ease(p, 0.425, 0.505), Math.hypot(w, h) * 0.504, dive);
    clockwork(c, p, Math.max(jewel, r), unit);
    if (!r) return;
    width = height = 2 * r;
    radius = r;
  } else if (box && p < 0.735) {
    if (p <= 0.349) return;
    // Perspective projection of the opening between the actual hinge edges.
    const s = boxScale(p),
      a = doorAngle(p);
    const factor = ((unit * 0.5) / Math.tan((BOX_FOV * Math.PI) / 360)) * s;
    const z = CAMERA_DISTANCE - 0.457 * s;
    const gap = (0.74 * (1 - Math.cos(a)) * factor) / (z - 0.37 * s * Math.sin(a));
    width = mix(Math.min((0.74 * factor) / z, gap), w, dive);
    height = mix((1.13 * factor) / z, h, dive);
    radius = unit * 0.052 * ease(p, 0.48, 0.57) * (1 - dive);
    turn = -0.155 * Math.sin(Math.PI * ease(p, 0.49, 0.71));
    // Grow the tunnel inside the open door before crossing the threshold.
    c.save();
    frame(c, width, height, 0);
    c.clip();
    if (p > 0.46) {
      c.globalAlpha = ease(p, 0.46, 0.53);
      c.fillStyle = '#163973';
      c.fill();
      c.globalAlpha = 1;
    }
    const iris = 1 - 0.44 * ease(p, 0.438, 0.545) * (1 - ease(p, 0.55, 0.68));
    width *= iris;
    height *= iris;
    vortex(c, p, width, height, unit, turn);
    c.restore();
    alpha = ease(p, 0.36, 0.41);
  } else if (!box) {
    tracks(c, p, w, h);
    if (p <= 0.49) return;
    const rise = ease(p, 0.49, 0.595);
    width = mix(unit * 0.74 * rise, w, dive);
    height = mix(unit * (0.004 + 0.3 * rise ** 2), h, dive);
    radius = unit * 0.06 * (1 - dive);
  }
  const arrive = ease(p, 0.678, 0.735);
  if (rect) {
    width = mix(w, rect.width, dock);
    height = mix(h, rect.height, dock);
    radius = (parseFloat(getComputedStyle(target!).borderRadius) || 0) * dock;
  } else if (p >= 0.735) {
    width = w;
    height = h;
    radius = 0;
  }
  c.save();
  c.globalAlpha = alpha;
  c.rotate(turn);
  frame(c, width, height, radius);
  c.fillStyle = bg;
  c.shadowColor = stone ? '#2beb9a' : box ? '#acdfff' : '#ff912e';
  c.shadowBlur = unit * dpr * 0.037 * (1 - arrive);
  c.fill();
  c.shadowBlur = 0;
  if (arrive < 1) {
    c.strokeStyle = stone ? '#89ffba' : box ? '#ffe9c9' : '#ffc367';
    c.lineWidth = unit * 0.012 * (1 - arrive);
    c.stroke();
  }
  c.clip();
  if (photo?.complete && photo.naturalWidth) {
    const cover = Math.max(w / photo.naturalWidth, h / photo.naturalHeight);
    const scale = rect
      ? mix(cover, Math.max(width / photo.naturalWidth, height / photo.naturalHeight), dock)
      : Math.max(
          Math.min(width, w) / photo.naturalWidth,
          Math.min(height, h) / photo.naturalHeight,
          cover * mix(0.29, 1, Math.pow(dive, 0.6))
        );
    const iw = photo.naturalWidth * scale,
      ih = photo.naturalHeight * scale;
    c.drawImage(photo, -iw / 2, -ih / 2, iw, ih);
    // Rewind concentric slices into registration, from the inside out.
    if (stone && p < 0.67) {
      for (let i = 1; i <= 3; i++) {
        const phase = 1 - ease(p, 0.435 + i * 0.019, 0.592 + i * 0.026);
        if (!phase) continue;
        c.save();
        c.beginPath();
        c.arc(0, 0, (radius * i) / 4, 0, tau);
        c.arc(0, 0, (radius * (i + 1)) / 4, 0, tau, true);
        c.clip('evenodd');
        c.rotate(phase * i * 0.27);
        c.drawImage(photo, -iw / 2, -ih / 2, iw, ih);
        c.restore();
      }
    }
    if (p < 0.7) {
      const glow = c.createRadialGradient(0, 0, 0, 0, 0, Math.max(1, Math.min(width, height) / 2));
      glow.addColorStop(0.52, 'transparent');
      glow.addColorStop(1, stone ? '#70ffbd' : box ? '#92cdff' : '#ffbe6a');
      c.globalAlpha *= 0.48 * (1 - ease(p, 0.54, 0.7));
      c.fillStyle = glow;
      c.fillRect(-width / 2, -height / 2, width, height);
    }
  }
  c.restore();
}
