import type { Plan } from '../atlas';

const agra: Plan = ({
  material,
  ground,
  rect,
  path,
  circle,
  line,
  clip,
  at,
  district,
  avenue,
  grove,
  texture,
  road,
}) => {
  ground('#eedbb9', 'sand');
  const bank = 'M382 -10C345 113 442 160 400 290S242 403 237 520H-11V-10Z';
  const east = 'M539 -12C473 92 420 90 503 209S546 313 420 525H779V-15Z';
  const water =
    'M400 -10C360 124 465 157 408 296S265 418 252 520H396C448 412 574 335 500 233S440 83 522 -15Z';
  path(water, '#8ed5cf', '#eee5ba', 3);
  texture('water', water);
  const blocks = ['#e6b999', '#d4b399', '#e0caad', '#edd5b9'];
  clip(bank, () =>
    at(0, -30, -16, () => district(-259, -50, 770, 724, 35, 29, blocks, '#fef1d9', '#f5e3c7'))
  );
  clip(east, () =>
    at(633, 221, 5, () => district(-252, -344, 499, 690, 47, 31, blocks, '#fdf0da', '#f3e1c6'))
  );
  const wall = 'M87 145Q154 96 227 146L273 193 264 276 197 312 103 287 70 232Z';
  path(wall, '#f2d5ac', '#c08765', 8);
  material('stone', wall, 0.4);
  line(wall, '#f3be89', 2);
  for (const [x, y] of [
    [87, 145],
    [227, 146],
    [273, 193],
    [264, 276],
    [197, 312],
    [103, 287],
    [70, 232],
  ])
    circle(x, y, 8, '#ce8f69', '#ffe6b4', 2);
  function garden(x: number, y: number, w: number, h: number) {
    rect(x, y, w, h, '#fef1d7', '#c79570', 2, 0);
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        const a = x + (i * w) / 4,
          b = y + (j * h) / 4;
        rect(a, b, w / 2 - 8, h / 2 - 8, '#bcd699', '#92b277');
        texture('orchard', rect(a, b, w / 2 - 13, h / 2 - 13, '#d0de9f'));
      }
    rect(x, y, 3.7, h - 4, '#8fd3cd');
    rect(x, y, w - 4, 3, '#8fd3cd');
    circle(x, y, 6, '#9cdcd6', '#f7edc9', 1.6);
  }
  garden(184, 241, 112, 92);
  garden(170, 177, 81, 34);
  garden(352, 246, 87, 114);
  garden(607, 304, 157, 169);
  garden(545, 418, 88, 49);
  garden(613, 88, 164, 108);
  for (const r of [
    'M-9 119L91 146L147 119 186 140 260 173 312 205 334 230L376 251 398 303 386 326 302 365 156 481',
    'M177 250L246 249 289 217 337 234 376 251',
    'M607 390V507M529 314L517 323 M666 383L769 410',
  ])
    road(r, 3, '#d6b88b', '#fff7df');
  for (const [x, y, w, h] of [
    [376, 251, 42, 22],
    [177, 250, 51, 18],
    [246, 249, 26, 38],
    [328, 286, 22, 10],
    [256, 217, 28, 24],
    [607, 248, 66, 47],
  ]) {
    rect(x, y, w, h, '#fffcee', '#d4bc96', 1.45);
    rect(x, y, w * 0.8, h * 0.74, '#faf0d6', '#c9b696', 0.75);
    circle(x, y, h * 0.28, '#fffdfa', '#bca984', 0.58);
  }
  for (const i of [-1, 1]) {
    for (const j of [-1, 1]) circle(607 + i * 36, 248 + j * 24, 4, '#fefbf5', '#c5ab83', 1);
    avenue(607 + i * 7, 275, 607 + i * 7, 377, 6, 1.7, '#6eaa76');
    rect(607 + i * 57, 247, 18, 37, '#cc8e66', '#fff1dc', 1.2);
    avenue(375 + i * 10, 208, 375 + i * 10, 224, 5, 1.6);
  }
  for (const [x, y] of [
    [402, 160],
    [512, 256],
    [317, 222],
    [336, 260],
    [358, 287],
    [307, 193],
    [490, 173],
    [692, 288],
    [286, 283],
    [532, 353],
  ])
    grove(x, y, 11, 16, 27, 2.3);
  line('M398 303Q460 331 517 323', '#fff9d9', 1.4, [2, 3]);
  rect(517, 323, 8, 6, '#c19363');
  for (let n = 0; n < 6; n++) rect(394 + n * 1.7, 303, 1.25, 12, '#c29b76');
};
export default agra;
