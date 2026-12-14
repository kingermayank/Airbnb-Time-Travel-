import * as THREE from 'three';

/**
 * Procedural textures for the immersive stays.
 * Everything is painted on a canvas at runtime, so a scene downloads no image files.
 */

// ---------- Noise ----------

function hash(x: number, y: number, seed: number) {
  let h = x * 374761393 + y * 668265263 + seed * 1442695041;
  h = (h ^ (h >>> 13)) * 1274126177;
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967295;
}

function smooth(t: number) {
  return t * t * (3 - 2 * t);
}

/** Tileable value noise; `period` is the grid size the noise wraps at. */
export function valueNoise(x: number, y: number, period: number, seed = 1) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = smooth(x - xi);
  const yf = smooth(y - yi);
  const w = (n: number) => ((n % period) + period) % period;
  const a = hash(w(xi), w(yi), seed);
  const b = hash(w(xi + 1), w(yi), seed);
  const c = hash(w(xi), w(yi + 1), seed);
  const d = hash(w(xi + 1), w(yi + 1), seed);
  return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
}

/** Tileable fractal noise in 0..1. u, v in 0..1. */
export function fbm(u: number, v: number, scale = 4, octaves = 4, seed = 1) {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let period = scale;
  for (let o = 0; o < octaves; o++) {
    sum += valueNoise(u * period, v * period, period, seed + o * 17) * amp;
    norm += amp;
    amp *= 0.5;
    period *= 2;
  }
  return sum / norm;
}

/** Smooth non-tiling noise for terrain heights (world units). */
export function terrainNoise(x: number, z: number, seed = 3) {
  let sum = 0;
  let amp = 1;
  let f = 1;
  for (let o = 0; o < 5; o++) {
    sum += (valueNoise(x * f, z * f, 1e9, seed + o) - 0.5) * amp;
    amp *= 0.5;
    f *= 2.03;
  }
  return sum;
}

// ---------- Colour helpers ----------

type RGB = [number, number, number];

export function hex(c: string): RGB {
  const n = parseInt(c.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mix(a: RGB, b: RGB, t: number): RGB {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function shade(c: RGB, k: number): RGB {
  return [c[0] * k, c[1] * k, c[2] * k];
}

// ---------- Texture factory ----------

const cache = new Map<string, THREE.CanvasTexture>();

type Painter = (ctx: CanvasRenderingContext2D, size: number) => void;

export function canvasTexture(key: string, size: number, paint: Painter, opts: { srgb?: boolean } = {}) {
  const cached = cache.get(key);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  paint(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  if (opts.srgb !== false) tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, tex);
  return tex;
}

/** Returns a clone sharing the image, with its own repeat. */
export function repeated(tex: THREE.Texture, rx: number, ry: number) {
  const t = tex.clone();
  t.repeat.set(rx, ry);
  t.needsUpdate = true;
  return t;
}

function pixels(ctx: CanvasRenderingContext2D, size: number, fn: (u: number, v: number) => RGB) {
  const img = ctx.createImageData(size, size);
  const d = img.data;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const c = fn(x / size, y / size);
      const i = (y * size + x) * 4;
      d[i] = c[0];
      d[i + 1] = c[1];
      d[i + 2] = c[2];
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}

// ---------- Painters ----------

/** Plaster, sand, regolith, mud brick render: a base colour with soft mottling. */
export function mottled(base: string, variance = 0.12, scale = 5, seed = 1, size = 256) {
  const c = hex(base);
  return canvasTexture(`mottled-${base}-${variance}-${scale}-${seed}`, size, (ctx, s) =>
    pixels(ctx, s, (u, v) => {
      const n = fbm(u, v, scale, 5, seed);
      const grain = (hash(Math.floor(u * s), Math.floor(v * s), seed + 9) - 0.5) * 0.05;
      return shade(c, 1 + (n - 0.5) * variance * 2 + grain);
    }),
  );
}

/** Polished marble with soft veins. */
export function marble(base = '#f2eee8', vein = '#b9b2a8', seed = 2, size = 512) {
  const b = hex(base);
  const vc = hex(vein);
  return canvasTexture(`marble-${base}-${vein}-${seed}`, size, (ctx, s) =>
    pixels(ctx, s, (u, v) => {
      const n = fbm(u, v, 3, 5, seed);
      const t = Math.abs(Math.sin((u + v * 0.6 + n * 1.8) * Math.PI * 3));
      const veinAmt = Math.pow(1 - t, 14) * 0.8 + fbm(u, v, 8, 3, seed + 5) * 0.08;
      return mix(b, vc, Math.min(1, veinAmt));
    }),
  );
}

/** Wooden planks running along u. */
export function planks(base: string, rows = 6, seed = 4, size = 512) {
  const c = hex(base);
  return canvasTexture(`planks-${base}-${rows}-${seed}`, size, (ctx, s) =>
    pixels(ctx, s, (u, v) => {
      const row = Math.floor(v * rows);
      const offset = hash(row, 0, seed) * 0.7;
      const plankU = (u + offset) % 1;
      const plank = Math.floor(plankU * 2);
      const tone = 0.82 + hash(row, plank, seed) * 0.3;
      const grain = fbm(u * 0.25 + row * 0.13, v * 3, 6, 3, seed) * 0.25 + Math.sin((v * rows * 14 + fbm(u, v, 4, 2, seed) * 6)) * 0.04;
      const edgeV = (v * rows) % 1;
      const seam = edgeV < 0.025 || (plankU * 2) % 1 < 0.006 ? 0.55 : 1;
      return shade(c, (tone + grain - 0.12) * seam);
    }),
  );
}

/** Square tiles (checkerboard when a and b differ). */
export function tiles(a: string, b: string, grout: string, count = 8, seed = 6, size = 512) {
  const ca = hex(a);
  const cb = hex(b);
  const cg = hex(grout);
  return canvasTexture(`tiles-${a}-${b}-${grout}-${count}`, size, (ctx, s) =>
    pixels(ctx, s, (u, v) => {
      const tx = Math.floor(u * count);
      const ty = Math.floor(v * count);
      const fx = (u * count) % 1;
      const fy = (v * count) % 1;
      if (fx < 0.04 || fy < 0.04) return cg;
      const base = (tx + ty) % 2 === 0 ? ca : cb;
      return shade(base, 0.94 + hash(tx, ty, seed) * 0.1 + (fbm(u, v, 6, 3, seed) - 0.5) * 0.06);
    }),
  );
}

/** Running-bond bricks or stone blocks. */
export function bricks(brick: string, mortar: string, rows = 8, cols = 4, seed = 7, size = 512) {
  const cb = hex(brick);
  const cm = hex(mortar);
  return canvasTexture(`bricks-${brick}-${mortar}-${rows}-${cols}-${seed}`, size, (ctx, s) =>
    pixels(ctx, s, (u, v) => {
      const row = Math.floor(v * rows);
      const shift = row % 2 ? 0.5 / cols : 0;
      const cu = (u + shift) % 1;
      const col = Math.floor(cu * cols);
      const fx = (cu * cols) % 1;
      const fy = (v * rows) % 1;
      if (fx < 0.035 || fy < 0.07) return shade(cm, 0.9 + fbm(u, v, 16, 2, seed) * 0.2);
      return shade(cb, 0.84 + hash(row, col, seed) * 0.28 + (fbm(u, v, 10, 3, seed) - 0.5) * 0.18);
    }),
  );
}

/** Wall panels with thin seams (sci-fi interiors, ship cabins). */
export function panels(base: string, seam: string, cols = 4, rows = 2, size = 256) {
  const c = hex(base);
  const sc = hex(seam);
  return canvasTexture(`panels-${base}-${seam}-${cols}-${rows}`, size, (ctx, s) =>
    pixels(ctx, s, (u, v) => {
      const fx = (u * cols) % 1;
      const fy = (v * rows) % 1;
      if (fx < 0.012 || fy < 0.012) return sc;
      const edge = Math.min(fx, 1 - fx, fy, 1 - fy);
      return shade(c, 0.97 + Math.min(edge * 2, 0.03) + (fbm(u, v, 4, 2, 11) - 0.5) * 0.03);
    }),
  );
}

/** Woven fabric / linen / rush matting. */
export function weave(base: string, contrast = 0.14, threads = 64, size = 256) {
  const c = hex(base);
  return canvasTexture(`weave-${base}-${contrast}-${threads}`, size, (ctx, s) =>
    pixels(ctx, s, (u, v) => {
      const a = Math.sin(u * threads * Math.PI * 2);
      const b = Math.sin(v * threads * Math.PI * 2);
      const over = (Math.floor(u * threads) + Math.floor(v * threads)) % 2 ? a : b;
      return shade(c, 1 + over * contrast * 0.5 + (fbm(u, v, 6, 3, 13) - 0.5) * 0.1);
    }),
  );
}

/** A rug or carpet with a border and a repeating medallion field. */
export function rug(field: string, border: string, accent: string, size = 512) {
  const cf = hex(field);
  const cb = hex(border);
  const ca = hex(accent);
  return canvasTexture(`rug-${field}-${border}-${accent}`, size, (ctx, s) =>
    pixels(ctx, s, (u, v) => {
      const e = Math.min(u, 1 - u, v, 1 - v);
      const fuzz = (fbm(u, v, 24, 2, 21) - 0.5) * 0.12;
      if (e < 0.06) return shade(cb, 1 + fuzz);
      if (e < 0.075) return shade(ca, 1 + fuzz);
      const mu = (u * 4) % 1 - 0.5;
      const mv = (v * 4) % 1 - 0.5;
      const d = Math.abs(mu) + Math.abs(mv);
      const motif = d < 0.18 ? ca : d < 0.24 ? cb : Math.abs(d - 0.38) < 0.03 ? ca : cf;
      return shade(motif, 1 + fuzz);
    }),
  );
}

/** Rough rock surface (caves, cliffs). */
export function rock(base: string, dark: string, seed = 15, size = 512) {
  const b = hex(base);
  const d = hex(dark);
  return canvasTexture(`rock-${base}-${dark}-${seed}`, size, (ctx, s) =>
    pixels(ctx, s, (u, v) => {
      const n = fbm(u, v, 4, 6, seed);
      const cracks = Math.pow(1 - Math.abs(fbm(u, v, 6, 3, seed + 3) - 0.5) * 2, 18);
      return shade(mix(d, b, n), 1 - cracks * 0.5);
    }),
  );
}

/** Greyscale noise for bump maps. */
export function bumpNoise(scale = 8, seed = 31, size = 256) {
  return canvasTexture(
    `bump-${scale}-${seed}`,
    size,
    (ctx, s) =>
      pixels(ctx, s, (u, v) => {
        const n = fbm(u, v, scale, 4, seed) * 255;
        return [n, n, n];
      }),
    { srgb: false },
  );
}

/** A sign, poster or label: text drawn on a coloured card. */
export function label(
  key: string,
  lines: string[],
  opts: { bg: string; fg: string; font?: string; size?: number; width?: number; height?: number },
) {
  const w = opts.width ?? 512;
  const h = opts.height ?? 512;
  const canvasKey = `label-${key}`;
  const cached = cache.get(canvasKey);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = opts.bg;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = opts.fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fs = opts.size ?? 64;
  ctx.font = opts.font ?? `700 ${fs}px "Figtree", "Helvetica Neue", Arial, sans-serif`;
  lines.forEach((line, i) => {
    ctx.fillText(line, w / 2, h / 2 + (i - (lines.length - 1) / 2) * fs * 1.25);
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cache.set(canvasKey, tex);
  return tex;
}

/** A free-form painting on a canvas (murals, maps, screens, friezes). */
export function painted(key: string, w: number, h: number, paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => void) {
  const canvasKey = `painted-${key}`;
  const cached = cache.get(canvasKey);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  paint(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cache.set(canvasKey, tex);
  return tex;
}
