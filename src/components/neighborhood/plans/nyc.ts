import type { Plan } from '../atlas';
import village from '../village.json';

export const streetLabels = village.streetLabels;

const nyc: Plan = ({ ground, clip, line, path, material, random, circle, avenue }) => {
  const water = ground('#bfe3f6');
  material('water', water, 0.17);
  const coast = path(village.coast, '#f3eee6', '#b3d9ea', 0.55);
  // Place illustrative frontage strips parallel to the actual street grid.
  // Build one batched path per swatch so the townhouses stay sharp at high zoom.
  clip(coast, () => {
    const roofs = ['#e4d7ca', '#e4dfd8', '#e8dccc', '#dcd8d2', '#d8c8be'];
    const lots = roofs.map(() => new Path2D()),
      trees = new Path2D();
    for (const segments of Object.values(streetLabels)) {
      for (const [x, y, angle, length] of segments) {
        const a = (angle * Math.PI) / 180,
          c = Math.cos(a),
          s = Math.sin(a);
        for (const side of [-1, 1]) {
          let start = -length / 2 + 2;
          while (start < length / 2 - 3) {
            const w = Math.min(2 + random() * 3.8, length / 2 - start - 1);
            const d = 3.4 + random() * 3.1;
            const base = side * (2.4 + random() * 0.6);
            const lot = lots[Math.floor(random() * lots.length)];
            const l = start + 0.1,
              r = start + w - 0.1,
              b = base + side * d;
            lot.moveTo(x + c * l - s * base, y + s * l + c * base);
            lot.lineTo(x + c * r - s * base, y + s * r + c * base);
            lot.lineTo(x + c * r - s * b, y + s * r + c * b);
            lot.lineTo(x + c * l - s * b, y + s * l + c * b);
            lot.closePath();
            if (random() < 0.2) {
              const px = x + c * l - s * (b + side),
                py = y + s * l + c * (b + side);
              trees.moveTo(px + 1, py);
              trees.arc(px, py, 1, 0, 2 * Math.PI);
            }
            start += w;
          }
        }
      }
    }
    lots.forEach((lot, i) => path(lot, roofs[i], '#cec6bb', 0.13));
    path(trees, '#b9d6a9aa');
  });
  const parks = path(village.parks, '#d4edc2');
  material('grass', parks, 0.27);
  // Washington Square's paths and central fountain.
  clip(parks, () => {
    line(
      'M520 260L569 335M589 301L504 292M525 260L589 301M515 322L559 269M530 278L543 296 575 315',
      '#fffcdf',
      1.15
    );
    avenue(523, 296, 544, 312, 3.1, 1.4);
    avenue(555, 288, 574, 301, 3, 1.6);
    circle(543, 296, 8, '#f4edda', '#fffae7', 1);
    circle(543, 296, 4.8, '#a7d9e4', '#fcfaf1', 0.8);
  });
  const streets = new Path2D(village.streets),
    avenues = new Path2D(village.avenues);
  line(streets, '#e6e0d9', 3.95);
  line(avenues, '#e0d8cc', 6.15);
  line(village.lanes, '#fffffc', 1.3);
  line(streets, '#ffffff', 3.12);
  line(avenues, '#fffefa', 5.4);
};
export default nyc;
