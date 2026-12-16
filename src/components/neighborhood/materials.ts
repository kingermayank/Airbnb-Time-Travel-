// The two sheets contain four overhead surface samples each. Their only job is
// to fill geographic features. Position and scale always come from the plan.
const sheets = {
  forest: ['landcover', 0, 0, 121],
  grass: ['landcover', 1, 0, 164],
  water: ['landcover', 0, 1, 156],
  sand: ['landcover', 1, 1, 171],
  stone: ['materials', 0, 0, 69],
  roofs: ['materials', 1, 0, 29],
  deck: ['materials', 0, 1, 89],
  regolith: ['materials', 1, 1, 215],
} as const;
type Surface = keyof typeof sheets;
type Paint = (canvas: CanvasRenderingContext2D) => void;

export function surfaceFills(paint: Paint[]) {
  const sources = new Map<string, Promise<HTMLImageElement>>();
  const patterns = new Map<Surface, CanvasPattern>();
  const pending = new Map<Surface, Promise<void>>();
  function sheet(name: string) {
    const existing = sources.get(name);
    if (existing) return existing;
    const image = new Image();
    image.src = '/images/neighborhoods/' + name + '.webp';
    const ready = image.decode().then(() => image);
    sources.set(name, ready);
    return ready;
  }
  async function prepare(surface: Surface) {
    const [name, col, row, size] = sheets[surface];
    const image = await sheet(name);
    const side = Math.floor(image.naturalWidth / 2);
    const canvas = document.createElement('canvas');
    const pixels = (canvas.width = canvas.height = side - 12);
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(image, col * side + 6, row * side + 6, pixels, pixels, 0, 0, pixels, pixels);
    const pattern = ctx.createPattern(canvas, 'repeat')!;
    pattern.setTransform(new DOMMatrix().scale(size / pixels));
    patterns.set(surface, pattern);
  }
  function material(surface: Surface, area: Path2D | string, opacity: number, strokeWidth = 0) {
    if (!pending.has(surface)) pending.set(surface, prepare(surface));
    const shape = typeof area === 'string' ? new Path2D(area) : area;
    paint.push(c => {
      const pattern = patterns.get(surface);
      if (!pattern) return;
      c.globalAlpha = opacity;
      if (strokeWidth) {
        c.strokeStyle = pattern;
        c.lineWidth = strokeWidth;
        c.stroke(shape);
      } else {
        c.fillStyle = pattern;
        c.fill(shape);
      }
      c.globalAlpha = 1;
    });
  }
  // All base colours and outlines still work if texture downloads fail.
  return {
    material,
    ready: async () => {
      await Promise.allSettled(pending.values());
      sources.clear();
    },
  };
}
