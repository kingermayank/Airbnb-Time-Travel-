import type { Plan } from '../atlas';

const bermuda: Plan = ({
  ground,
  material,
  texture,
  circle,
  rect,
  path,
  outline,
  line,
  grove,
  at,
  random,
}) => {
  ground('#b3f0e1');
  // Nested isobaths run down the shelf, with dense lines at the channel.
  const depths = [
    '#95e8dc',
    '#78e0d9',
    '#6ddcd8',
    '#61d5d6',
    '#56cfd6',
    '#4cc8d6',
    '#44c1d5',
    '#3ab6d0',
    '#37adce',
    '#32a4c9',
    '#309bc6',
    '#2c91c0',
    '#2688bb',
    '#247fb6',
    '#2177ae',
    '#216dab',
    '#2166a0',
    '#215e98',
  ];
  for (const [i, color] of depths.entries()) {
    const bed = new Path2D();
    const slope = i / depths.length;
    bed.moveTo(790, -5);
    for (let y = -5; y < 520; y += 2) {
      const x =
        55 +
        slope * 696 +
        103 * Math.cos(y / 97) +
        34 * Math.sin(y / 44) +
        15 * Math.cos(y / 15 + slope * 3) +
        6 * Math.cos(y / 7 + slope * 5) +
        1.6 * Math.sin(y * 0.36 + slope * 7);
      bed.lineTo(x, y);
    }
    bed.lineTo(790, 520);
    bed.closePath();
    path(bed, color, i % 3 ? '#e4ffff65' : '#e4ffffa6', i % 3 ? 0.5 : 0.85);
  }
  texture('water', 'M0 0H760V507H0Z', 0.54);
  for (const [x, y, rx, ry] of [
    [118, 167, 44, 23],
    [271, 319, 42, 17],
    [474, 415, 39, 25],
    [391, 87, 20, 9],
    [15, 310, 33, 95],
    [120, 491, 58, 44],
  ]) {
    for (let n = 5; n > 0; n--)
      path(outline(x, y, rx + n * 3.2, ry + n * 2.2, 5, 0.14), '#a7f3de3a', '#d4fff5af', 0.62);
    path(outline(x, y, rx, ry, 5, 0.14), '#96e7cd', '#adefce');
    grove(x, y, rx, ry, Math.ceil((rx * ry) / 11), 3.3, ['#65caba', '#d1efd2', '#eeedbd']);
  }
  for (let i = 0; i < 80; i++) {
    const x = random() * 760,
      y = random() * 507;
    line('M' + x + ' ' + y + 'q4 -2 9 -2', '#ffffff58', 0.64);
  }
  for (const [x, y] of [
    [541, 242],
    [707, 201],
    [326, 183],
    [423, 175],
    [381, 274],
    [367, 102],
  ]) {
    circle(x, y, 5.6, '#ffffff35', '#fff9df', 0.5);
    circle(x, y, 2.2, '#f9cf7c', '#fffef6');
  }
  line('M326 183L423 175 541 242 381 274Z', '#eefdff96', 0.8, [3, 4]);
  // Outer floats, the deck and the sheltered launch alongside the station.
  for (const [x, y] of [
    [345, 221],
    [389, 221],
    [345, 255],
    [389, 255],
  ]) {
    circle(x, y, 2.6, '#c6c8bf', '#f6fff9', 0.65);
    circle(x, y, 1.3, '#82959b', '#f6fff9', 0.35);
  }
  material('deck', rect(367, 238, 43, 35, '#b3a697', '#fff9ee', 1.1), 0.66);
  for (let i = 0; i < 6; i++) line('M346 ' + (248 + i * 1.05) + 'h42', '#f1debf', 0.3);
  for (let i = 0; i < 10; i++) rect(348 + i * 4.15, 254.6, 2.1, 1.3, '#eee8d0', '#978774', 0.24);
  for (let i = 0; i < 5; i++) rect(363 + i * 4.5, 222, 3.5, 1.55, '#f1f1e8', '#948975', 0.33);
  rect(367, 235, 38, 23, '#eee7d9', '#ad9c8e');
  for (const x of [352, 382]) {
    for (let j = 0; j < 5; j++) rect(x, 227 + j * 3.75, 5.4, 3.1, '#97b2be', '#738e97', 0.32);
    line('M' + x + ' 225.5v18', '#e3ebe7', 0.37);
  }
  rect(367, 236, 21, 13, '#d6e3df', '#a2b9bd', 0.62);
  for (let i = 0; i < 8; i++) line('M' + (358 + i * 2.5) + ' 230v12', '#f3fff7', 0.46);
  line('M356 236h22', '#a2b9bd', 0.5);
  rect(363, 250, 17, 3, '#e3d9c6', '#fff7de', 0.35);
  for (let j = 0; j < 5; j++) rect(376 + j * 1.55, 249, 1, 4, '#ecdeca', '#8e988b', 0.21);
  rect(355, 218, 14, 13, '#f1dfbf', '#fff8d6');
  circle(355, 215, 5, '#fdfcf4', '#c7bda8');
  rect(400, 248, 32, 4, '#d1b997', '#fff9ed');
  rect(415, 253, 4, 15, '#d1b997', '#fff9ed');
  for (let x = 390; x < 414; x += 1.35) line('M' + x + ' 246v4', '#f6ecd7', 0.4);
  for (const y of [247, 258]) circle(415, y, 0.8, '#927e6e', '#f5dfb8', 0.25);
  line('M416 256L422 258', '#e7f5ec', 0.4);
  at(425, 260, 24, () => {
    rect(0, 0, 13, 6, '#fff', '#97b4be', 0.7, 3);
    rect(0, 0, 6, 3, '#ddc1a6');
  });
};
export default bermuda;
