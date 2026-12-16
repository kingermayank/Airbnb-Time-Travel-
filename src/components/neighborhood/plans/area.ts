import type { Plan } from '../atlas';

// The barracks are an invented desert holiday camp.
const area: Plan = ({
  material,
  ground,
  path,
  outline,
  hill,
  rect,
  road,
  line,
  at,
  circle,
  texture,
  grove,
  random,
}) => {
  ground('#f7dfba');
  const rock = ['#f5d5ad', '#edcaa3', '#eec297', '#e9b78c', '#dea984', '#d6a080'];
  for (const [x, y, w, h] of [
    [-5, 162, 161, 200],
    [162, 23, 144, 106],
    [333, 24, 110, 69],
    [491, 3, 140, 103],
    [38, 457, 164, 127],
    [359, 514, 217, 91],
  ])
    hill(x, y, w, h, rock, '#ffe7c7', x, 0.14);
  texture('sand', 'M0 0H760V507H0Z');
  for (let i = 0; i < 94; i++)
    grove(random() * 650, random() * 507, 13, 9, 7, 1.45, ['#beb98a', '#cab87e', '#a5ad7f']);
  const lake = outline(752, 255, 185, 301, 4, 0.098);
  path(lake, '#f2eadd', '#f9f1da', 4);
  texture('rock', lake, 0.6);
  for (let i = 0; i < 10; i++)
    line(
      outline(753, 255, 184 - i * 4, 300 - i * 4, 4, 0.098),
      i % 2 ? '#e7dbc7' : '#fbf0e0',
      0.61
    );
  const village = rect(368, 264, 306, 157, '#f2d4b0', '#ecd0a8', 1.3, 27);
  material('stone', village, 0.43);
  for (const d of [
    'M-24 261 Q105 261 178 286H505L530 226 579 180L742 -12',
    'M84 137L99 158 67 201 99 243 178 266 193 286',
    'M114 262L114 301 185 345 259 362 350 365 432 420 467 519',
    'M302 286V201L347 164 412 143 439 81 544 -35',
    'M273 287L301 248H488L505 286',
    'M243 288V344H484V248',
    'M352 344V224H302',
    'M302 202H443L485 220V248',
    'M363 343L440 373 572 334 651 351',
  ])
    road(d, 3.3, '#dcb690', '#fff6df');
  for (const d of [
    'M247 257L286 257 301 248 M410 263V286 M350 225H385 M302 252L352 262 410 263 462 252',
    'M263 314H468M444 344V289M375 315V289M312 314V287',
    'M302 202L248 204 220 249H303 M396 201V246 M453 206V248 M302 201L206 176 162 214 100 202',
  ]) {
    line(d, '#c8af89', 1.7);
    line(d, '#ffefd2', 1.15, [4, 1]);
  }
  for (const [x, y] of [
    [274, 229],
    [427, 234],
    [274, 302],
    [333, 274],
    [465, 301],
    [393, 328],
  ]) {
    rect(x, y, 29, 12, '#dac7a9', '#fbf0cd', 0.55);
    for (let i = 0; i <= 8; i++)
      line('M' + (x - 12 + i * 3) + ' ' + (y - 5) + 'v4m0 2v4', '#fff2d7', 0.48);
    for (const a of [-9, 8]) grove(x + a, y - 7, 4, 2, 5, 1.1, ['#afaf75', '#c0b682']);
  }
  for (let i = 0; i < 7; i++) {
    rect(253 + i * 7, 209, 4, 8, '#e7c69c', '#c79d73', 0.6);
    rect(375 + i * 7, 335, 4, 8, '#e7c69c', '#c79d73', 0.6);
  }
  for (const [x, y] of [
    [321, 225],
    [352, 225],
    [385, 225],
    [289, 257],
    [312, 315],
    [343, 315],
    [375, 315],
    [441, 321],
    [243, 257],
    [410, 263],
    [462, 252],
    [579, 180],
  ]) {
    rect(x, y, 25, 20, '#f7e2c6', '#dabb99');
    rect(x, y, 21, 13, '#e1bf99', '#b19980', 0.86);
    for (let h = -9; h <= 10; h += 3) rect(x + h, y, 0.6, 12, '#f9e4cc');
    line('M' + (x - 9) + ' ' + y + 'h18', '#a68d76', 0.5);
  }
  for (const [x, y] of [
    [410, 263],
    [485, 220],
    [84, 137],
    [113, 155],
    [366, 199],
  ]) {
    circle(x, y, 10, '#eae5cb', '#ba9676', 1);
    circle(x, y, 7, '#d0bba4', '#fff9e4');
    circle(x, y, 3, '#faf3dc');
  }
  rect(432, 213, 36, 17, '#dce0a5');
  grove(432, 213, 15, 8, 28, 1.6);
  at(611, 116, -62, () => {
    rect(0, 0, 94, 7, '#dacdbf');
    line('M-46 0H46', '#fff9f2', 0.88, [4, 3]);
  });
};
export default area;
