import { surfaceFills } from './materials';
import type { MapId } from './places';

type Camera = { x: number; y: number; s: number };
type Canvas = CanvasRenderingContext2D;
type Shape = Path2D | string;
type Paint = (c: Canvas) => void;
export type Plan = (pen: ReturnType<typeof createPen>) => void;

// Build geometry once, in the same local coordinates as the pins. Plans have
// no tilt, perspective transform, lighting or cast shadows.
function createPen(paint: Paint[], material: ReturnType<typeof surfaceFills>['material']) {
  let seed = 73681;
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const radians = Math.PI / 180;
  const path = (geometry: Shape, fill: string, stroke = '', width = 1, dash: number[] = []) => {
    const shape = typeof geometry === 'string' ? new Path2D(geometry) : geometry;
    paint.push(c => {
      if (fill) {
        c.fillStyle = fill;
        c.fill(shape);
      }
      if (stroke) {
        c.strokeStyle = stroke;
        c.lineWidth = width;
        if (dash.length) c.setLineDash(dash);
        c.stroke(shape);
        if (dash.length) c.setLineDash([]);
      }
    });
    return shape;
  };
  const line = (d: Shape, color: string, width = 1, dash?: number[]) =>
    path(d, '', color, width, dash);
  const circle = (x: number, y: number, r: number, fill: string, stroke = '', w = 1, ry = r) => {
    const s = new Path2D();
    s.ellipse(x, y, r, ry, 0, 0, Math.PI * 2);
    return path(s, fill, stroke, w);
  };
  function rect(
    x: number,
    y: number,
    w: number,
    h: number,
    fill: string,
    stroke = '',
    sw = 0.7,
    r = 0.6
  ) {
    const s = new Path2D();
    s.roundRect(x - w / 2, y - h / 2, w, h, r);
    return path(s, fill, stroke, sw);
  }
  function clip(shape: Shape, fn: () => void) {
    const area = typeof shape === 'string' ? new Path2D(shape) : shape;
    paint.push(c => {
      c.save();
      c.clip(area);
    });
    fn();
    paint.push(c => c.restore());
  }
  function at(x: number, y: number, angle: number, fn: () => void) {
    paint.push(c => {
      c.save();
      c.translate(x, y);
      c.rotate(angle * radians);
    });
    fn();
    paint.push(c => c.restore());
  }
  function road(d: Shape, width = 3.2, edge = '#d5cfc2', fill = '#fffefa') {
    const s = line(d, edge, width + 1.1);
    line(s, fill, width);
  }
  function pond(d: Shape, width: number, water = '#91d3e0', bank = '#eff4da') {
    const s = line(d, bank, width + 3);
    line(s, water, width);
    material('water', s, 0.27, width);
  }
  // A closed irregular outline. Share the phase between successive contours
  // to keep their ridges parallel even at high zoom.
  function outline(x: number, y: number, rx: number, ry: number, phase: number, rough = 0.1) {
    const s = new Path2D();
    const n = rx + ry > 75 ? 180 : 80;
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * Math.PI) / n;
      const r =
        1 +
        rough *
          (Math.sin(a * 3 + phase) +
            0.55 * Math.sin(a * 6 - phase) +
            0.38 * Math.sin(a * 9 + 2 * phase) +
            0.24 * Math.cos(a * 15 + phase) +
            0.09 * Math.sin(a * 27 - phase));
      s.lineTo(x + rx * r * Math.cos(a), y + ry * r * Math.sin(a));
    }
    s.closePath();
    return s;
  }
  function hill(
    x: number,
    y: number,
    rx: number,
    ry: number,
    colors: string[],
    stroke: string,
    phase = random() * 10,
    rough = 0.1
  ) {
    for (let i = 0; i < colors.length; i++) {
      const t = 1 - (i * 0.76) / colors.length;
      path(outline(x, y, rx * t, ry * t, phase, rough), colors[i], stroke, 0.55);
    }
  }
  // Seeded groups, drawn as one path per colour, stay put during pan and zoom.
  function grove(
    x: number,
    y: number,
    rx: number,
    ry: number,
    count: number,
    r = 2.8,
    colors = ['#9ec77e', '#88b871', '#b0cf85']
  ) {
    for (const color of colors) {
      const group = new Path2D();
      for (let i = 0; i < count / colors.length; i++) {
        const angle = random() * Math.PI * 2,
          t = Math.sqrt(random()),
          size = r * (0.46 + random() * 0.75);
        const cx = x + t * rx * Math.cos(angle),
          cy = y + t * ry * Math.sin(angle);
        // Uneven canopy edges distinguish woods from rows of planted trees.
        for (let j = 0; j < 14; j++) {
          const a = (j * Math.PI) / 7;
          const r = size * (j % 2 ? 0.9 : 1.03) * (1 + 0.16 * Math.cos(a * 3 + cx));
          const px = cx + r * Math.cos(a),
            py = cy + r * Math.sin(a);
          if (j === 0) group.moveTo(px, py);
          else group.lineTo(px, py);
        }
        group.closePath();
      }
      path(group, color.length === 7 ? color + 'be' : color, '#31563f23', 0.22);
    }
  }
  function avenue(
    x: number,
    y: number,
    xx: number,
    yy: number,
    gap = 7,
    r = 2.2,
    color = '#91bb73'
  ) {
    const n = Math.max(1, Math.round(Math.hypot(xx - x, yy - y) / gap));
    const group = new Path2D();
    for (let i = 0; i <= n; i++) {
      const a = x + (i * (xx - x)) / n,
        b = y + (i * (yy - y)) / n;
      group.moveTo(a + r, b);
      group.arc(a, b, r, 0, Math.PI * 2);
    }
    path(group, color);
  }
  // Perimeter buildings, courtyards and occasional pocket parks in city blocks.
  function district(
    x: number,
    y: number,
    w: number,
    h: number,
    block: number,
    height: number,
    colors: string[],
    street = '#fffefa',
    land = '#efebe4'
  ) {
    const footprints = colors.map(() => new Path2D());
    const seams = new Path2D(),
      trees = new Path2D(),
      parcels = new Path2D();
    const tree = (x: number, y: number, r: number) => {
      trees.moveTo(x + r, y);
      trees.arc(x, y, r, 0, 2 * Math.PI);
    };
    const lawns = new Path2D();
    const alleys = new Path2D();
    rect(x + w / 2, y + h / 2, w, h, street);
    for (let i = x; i < x + w; i += block)
      for (let j = y; j < y + h; j += height) {
        alleys.roundRect(i + 1.6, j + 1.6, block - 3.2, height - 3.2, 1);
        if (random() < 0.055) {
          lawns.rect(i + 2.2, j + 2.2, block - 4.4, height - 4.4);
          for (let k = 0; k < 20; k++)
            tree(
              i + 4 + random() * (block - 8),
              j + 4 + random() * (height - 8),
              0.65 + random() * 1.1
            );
          seams.moveTo(i + 2, j + 2);
          seams.lineTo(i + block - 2, j + height - 2);
          continue;
        }
        if (random() < 0.76) {
          for (let k = 0; k < 5; k++)
            tree(
              i + block * 0.34 + random() * block * 0.32,
              j + height * 0.42 + random() * height * 0.16,
              1 + random() * 1.25
            );
        }
        if (random() < 0.4) for (let k = 6; k < height; k += 7) tree(i + 1.8, j + k, 1.26);
        if (random() < 0.33) for (let k = 6; k < block; k += 6) tree(i + k, j + 1.82, 1.12);
        const depth = height * 0.22;
        for (const offset of [j + 3, j + height - 3 - depth]) {
          let left = i + 3;
          while (left < i + block - 6) {
            const size = Math.min(4 + random() * 9, i + block - 3 - left);
            const k = Math.floor(random() * colors.length);
            const h = depth * (0.8 + random() * 0.33);
            footprints[k].rect(left, offset, size, h);
            parcels.moveTo(left - 0.3, offset);
            parcels.lineTo(left - 0.3, offset + h);
            if (random() < 0.55) {
              seams.moveTo(left + 0.2, offset + h / 2);
              seams.lineTo(left + size - 0.2, offset + h / 2);
              seams.rect(left + 1, offset + 1, 1.3, 1.5);
            }
            if (random() < 0.3)
              footprints[k].rect(
                left + size * 0.23,
                offset === j + 3 ? offset + h : offset - 2,
                size * 0.45,
                2
              );

            left += size + 0.75;
          }
        }
        if (random() < 0.7) footprints[0].rect(i + 3, j + depth + 4, depth, height - 2 * depth - 8);
        if (random() < 0.7)
          footprints[1].rect(i + block - depth - 3, j + depth + 4, depth, height - 2 * depth - 8);
      }
    path(alleys, land);
    material('stone', alleys, 0.3);
    path(lawns, '#cfe6b6');
    material('grass', lawns, 0.34);
    footprints.forEach((p, i) => {
      path(p, colors[i], '#71584440', 0.28);
      material(i % 3 === 1 ? 'roofs' : 'stone', p, i % 3 === 1 ? 0.33 : 0.48);
    });
    line(seams, '#fffdfbbd', 0.37);
    line(parcels, '#937f6f51', 0.32);
    path(trees, '#95c074', '#6596614d', 0.25);
    material('forest', trees, 0.42);
  }
  // Surface signatures follow the survey coordinates, never screen pixels.
  // Short marks distinguish marshes, exposed rock, water and open grassland.
  type Surface = 'water' | 'meadow' | 'rock' | 'sand' | 'orchard' | 'marsh';
  const patterns = new Map<string, CanvasPattern>();
  function surfacePattern(surface: Surface, opacity: number) {
    const id = surface + opacity;
    const cached = patterns.get(id);
    if (cached) return cached;
    const ink = new Path2D(),
      pale = new Path2D();
    const tile = document.createElement('canvas');
    tile.width = tile.height = 600;
    const brush = tile.getContext('2d')!;
    brush.scale(4, 4);
    brush.lineCap = 'round';
    let patternSeed = 4357;
    const sample = () => {
      patternSeed = Math.imul(48271, patternSeed) >>> 0;
      return patternSeed / 4294967296;
    };
    const rows = surface === 'orchard' ? 22 : 24;
    for (let i = 0; i < rows * rows; i++) {
      const x = (((i % rows) + (surface === 'orchard' ? 0.5 : sample())) * 150) / rows;
      const y = ((Math.floor(i / rows) + (surface === 'orchard' ? 0.5 : sample())) * 150) / rows;
      if (surface === 'water') {
        if (sample() < 0.64) continue;
        pale.moveTo(x, y);
        pale.quadraticCurveTo(x + 1, y - 0.42, x + 2 + sample() * 3, y - 0.4);
        if (i % 4 === 0) {
          ink.moveTo(x - 1, y + 0.68);
          ink.lineTo(x + 1, y + 0.5);
        }
      } else if (surface === 'meadow' || surface === 'marsh') {
        if (sample() < 0.42) continue;
        const len = surface === 'marsh' ? 2 : 0.88;
        ink.moveTo(x, y);
        ink.lineTo(x - 0.56, y - len);
        ink.moveTo(x + 0.5, y);
        ink.lineTo(x + 0.98, y - 0.8 * len);
        pale.moveTo(x - 0.6, y + 0.37);
        pale.lineTo(x + 0.87, y + 0.2);
      } else if (surface === 'orchard') {
        ink.moveTo(x + 1.6, y);
        ink.arc(x, y, 1.6, 0, 2 * Math.PI);
        pale.moveTo(x + 0.77, y);
        pale.arc(x, y, 0.77, 0, 2 * Math.PI);
      } else {
        for (let j = 0; j < (surface === 'sand' ? 5 : 2); j++) {
          const px = x + sample() * 5,
            py = y + sample() * 5;
          ink.moveTo(px, py);
          ink.lineTo(px + sample() * 0.46, py - 0.12);
        }
        if (i % 3 === 0) {
          pale.moveTo(x, y);
          pale.lineTo(x + sample() * 1.6, y - 0.29);
        }
      }
    }
    brush.globalAlpha = opacity;
    brush.strokeStyle = surface === 'meadow' || surface === 'marsh' ? '#396e444c' : '#67412a45';
    brush.lineWidth = 0.38;
    brush.stroke(ink);
    if (surface === 'orchard') {
      brush.fillStyle = '#51874687';
      brush.fill(ink);
    }
    brush.strokeStyle = '#ffffff6b';
    brush.lineWidth = 0.42;
    brush.stroke(pale);
    const pattern = brush.createPattern(tile, 'repeat')!;
    pattern.setTransform(new DOMMatrix().scale(0.25));
    patterns.set(id, pattern);
    return pattern;
  }
  function texture(surface: Surface, area: Shape, opacity = 1) {
    if (surface === 'meadow' || surface === 'marsh' || surface === 'orchard')
      material('grass', area, opacity * 0.31);
    if (surface === 'sand') material('sand', area, opacity * 0.47);
    if (surface === 'rock') material('regolith', area, opacity * 0.49);
    if (surface === 'water') material('water', area, opacity * 0.41);
    const pattern = surfacePattern(surface, opacity * 0.56);
    const shape = typeof area === 'string' ? new Path2D(area) : area;
    paint.push(c => {
      c.fillStyle = pattern;
      c.fill(shape);
    });
  }
  const ground = (color: string, surface?: Surface) => {
    const area = rect(380, 253, 768, 516, color);
    if (surface) texture(surface, area);
    return area;
  };
  return {
    material,
    texture,
    path,
    line,
    circle,
    rect,
    road,
    pond,
    at,
    clip,
    outline,
    hill,
    grove,
    avenue,
    district,
    ground,
    random,
  };
}

const plans = import.meta.glob<{ default: Plan; streetLabels?: Record<string, number[][]> }>(
  './plans/*.ts'
);

export async function loadPlan(key: MapId, signal: AbortSignal) {
  const { default: draw, streetLabels } = await plans['./plans/' + key + '.ts']();
  if (signal.aborted) return null;
  const paint: Paint[] = [];
  const fills = surfaceFills(paint);
  draw(createPen(paint, fills.material));
  await fills.ready();
  if (signal.aborted) return null;
  function project(c: Canvas, x: number, y: number, z: number) {
    c.save();
    c.translate(x, y);
    c.scale(z, z);
    c.lineJoin = c.lineCap = 'round';
    for (const draw of paint) draw(c);
    c.restore();
  }

  // Pan and pinch against a small cached overview. Repaint the visible window
  // from vectors at native resolution as soon as the camera settles.
  const preview = document.createElement('canvas');
  preview.width = 1710;
  preview.height = 1140;
  project(preview.getContext('2d', { alpha: false })!, 0, 0, 2.25);
  let settle = 0;
  signal.addEventListener('abort', () => window.clearTimeout(settle), { once: true });
  function terrain(
    ctx: Canvas,
    cam: Camera,
    width: number,
    height: number,
    dpr: number,
    redrawLabels: () => void
  ) {
    window.clearTimeout(settle);
    const s = cam.s,
      x = width / 2 - cam.x * s,
      y = height / 2 - cam.y * s;
    ctx.drawImage(preview, x, y, s * 760, (s * 760) / 1.5);
    if (s * dpr > 2.25)
      settle = window.setTimeout(() => {
        project(ctx, x, y, s);
        if (streetLabels) redrawLabels();
      }, 90);
  }
  return { terrain, streetLabels };
}
