import type { Plan } from '../atlas';

const mars: Plan = ({
  material,
  ground,
  texture,
  path,
  outline,
  line,
  circle,
  rect,
  at,
  road,
  hill,
  random,
}) => {
  ground('#f7cbae');
  const contours = [
    '#f7c3a2',
    '#f5bb9a',
    '#f0b08c',
    '#eda280',
    '#e69876',
    '#e18e6e',
    '#dd8265',
    '#d57b5d',
  ];
  for (const [x, y, w, h, f] of [
    [20, 114, 225, 178, 3],
    [740, 124, 202, 202, 5],
    [612, 467, 166, 74, 1],
    [205, 543, 212, 107, 6],
    [75, 342, 67, 106, 4],
  ])
    hill(x, y, w, h, contours, '#ffdbb6', f, 0.14);
  texture('sand', 'M0 0H760V507H0Z', 0.82);
  material('sand', outline(259, 252, 130, 124, 3, 0.19), 0.22);
  for (let i = 0; i < 230; i++) {
    const x = random() * 760,
      y = random() * 507,
      r = 1 + random() ** 3 * 7;
    circle(x, y, r, '#e7977338', '#fff4d459', 0.65);
    if (r > 4) circle(x, y, r * 0.65, '', '#d38d6e5e', 0.48);
  }
  for (let i = 0; i < 9; i++)
    line('M240 ' + (390 + i * 7) + 'q40 -34 92 -26t88 -17', '#eca88bcc', 0.65);
  material('sand', path(outline(421, 308, 22, 17, 3, 0.19), '#eaa983', '#fed8b5', 0.8), 0.55);
  for (const i of [0.6, 0.85]) line(outline(421, 308, 22 * i, 17 * i, 3, 0.19), '#fff1cd90', 0.54);
  for (let i = 0; i < 5; i++)
    line(
      'M' + (500 + i * 3) + ' ' + (310 + i * 3) + 'q28 -20 65 -1t39 -38',
      i % 2 ? '#ffedc9' : '#d6886b',
      0.7
    );
  for (const d of [
    'M257 268Q326 320 395 289L407 260 431 255 439 213',
    'M379 218Q317 187 277 229 M440 213Q455 269 429 316',
    'M287 281L364 285 379 268Q396 299 425 289L435 275',
    'M171 176Q139 210 85 206L55 239',
    'M189 345L143 304 100 343',
    'M582 420Q604 410 614 381T686 390',
  ]) {
    line(d, '#ffe2c5', 1.8);
    line(d, '#bf7954', 0.85, [3, 2]);
  }
  // Survey strips and small enclosed growing plots beside the habitat.
  for (const [x, y, angle] of [
    [341, 264, 6],
    [321, 264, 6],
    [414, 272, -13],
    [288, 221, 7],
    [420, 245, -12],
  ]) {
    at(x, y, angle, () => {
      rect(0, 0, 18, 13, '#efc6a1', '#fff1d9', 0.72);
      for (let row = -1; row < 2; row++) {
        rect(0, row * 3.7, 15, 2.65, row === 0 ? '#b6b397' : '#c3bd9f', '#f4ead0', 0.35, 1);
        line('M-6 ' + row * 3.7 + 'h12', '#d9d6b2', 0.46);
      }
    });
  }
  circle(379, 241, 24, '#f2c59d', '#ffd8b7', 2);
  circle(379, 241, 24, '', '#c08466', 0.72);
  circle(379, 241, 18, '', '#fff0d4', 1.4);
  for (let i = 0; i < 12; i++)
    at(379, 241, i * 30, () => rect(0, -18, 6, 4, '#ffebd6', '#c7a283', 0.58, 1));
  for (const d of [
    'M-10 94 Q112 114 146 156 L183 179 Q223 183 242 195 L274 228 325 232 379 241 425 213 Q478 179 497 174 L515 155 Q532 134 558 88 T652 -7',
    'M274 228L246 283 185 337 160 361 144 443 72 509',
    'M257 268L287 281 325 232',
    'M379 241L391 292Q431 328 511 329L550 327 616 301 772 391',
    'M511 329L559 357 578 416 612 431 630 517',
    'M325 225L379 219 439 213 407 231 400 253Q394 266 379 268Q349 261 349 242L325 225',
  ])
    road(d, 2.1, '#d69f7a', '#fff2d9');
  for (const [x, y] of [
    [379, 241],
    [146, 156],
    [612, 431],
    [160, 361],
    [439, 213],
    [325, 225],
    [257, 268],
    [515, 155],
  ]) {
    circle(x, y, 11, '#f5dfbf', '#d19878', 1.2);
    circle(x, y, 6, '#fff6e3', '#ad9d8c');
    for (let i = 0; i < 4; i++) at(x, y, 90 * i, () => rect(0, 10, 6, 6, '#f2ede3', '#bd9276'));
  }
  for (const [x, y] of [
    [407, 231],
    [491, 177],
    [465, 158],
    [582, 420],
    [178, 151],
  ])
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) rect(x + i * 7, y + j * 4.8, 6, 4, '#928b8c', '#fff0d8', 0.42);
  for (const [x, y] of [
    [349, 242],
    [379, 219],
    [379, 268],
  ]) {
    rect(x, y, 9, 6, '#fff2dd', '#c29676', 0.65, 1.2);
    for (const k of [-2, 0, 2]) line('M' + (x + k) + ' ' + (y - 2) + 'v4', '#c3987c', 0.48);
  }
  for (let i = 0; i < 5; i++) rect(277 + i * 5, 281, 4, 14, '#b7bf93', '#fef2d0');
};
export default mars;
