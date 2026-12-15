import type { Plan } from '../atlas';

const tokyo: Plan = ({
  material,
  ground,
  district,
  at,
  clip,
  road,
  pond,
  rect,
  circle,
  line,
  grove,
  avenue,
}) => {
  ground('#f4edf0');
  const roofs = ['#d0d3df', '#d9d4d1', '#e8cdc8', '#d7d1e0', '#efdbcf'];
  const blocks = (x: number, y: number, angle: number) =>
    at(x, y, angle, () => district(-510, -440, 1020, 880, 35, 30, roofs, '#fff', '#ece9e8'));
  blocks(370, 250, -14);
  clip('M0 0H144L235 180 197 380 388 515H0Z', () => blocks(176, 211, 19));
  clip('M348 -4H780V512H654L573 309 481 228 418 111Z', () => blocks(498, 202, 13));
  const canal = 'M-10 -12 C5 120 128 111 81 228 S111 352 223 517';
  pond(canal, 47, '#8accdf', '#b5daa8');
  for (const d of [
    'M-14 281L71 255L132 240 180 252 252 222 307 241 380 259 455 231 528 226 661 245 769 269',
    'M160 -12L242 166V226L232 333 310 400 353 525',
    'M245 -23L307 241 381 295 415 349 413 473',
    'M357 -33L411 248 404 300 441 450 514 525',
    'M524 0L469 230 542 275 600 306 657 296 693 245 731 0',
    'M-15 378L201 353 242 328L310 323 381 295 423 348 494 339 542 314 629 359 775 419',
    'M47 44L205 164 242 166 370 122 665 151 779 147',
    'M210 472L301 417 510 406 710 512',
  ])
    road(d, 5, '#d5cccb');
  rect(691, 177, 85, 91, '#cce4bf', '#fdf5ed', 4, 5);
  rect(694, 182, 39, 22, '#f1b295', '#fff3e2', 2);
  rect(694, 185, 20, 10, '#fddac4');
  road('M694 192V245', 3.2);
  avenue(682, 191, 682, 223);
  avenue(706, 191, 706, 223);
  rect(694, 221, 22, 3, '#dc8361');
  for (const [x, y] of [
    [297, 173],
    [351, 222],
    [385, 343],
    [287, 380],
  ]) {
    circle(x, y, 23, '#f8f7f0', '#ece1d7', 2);
    circle(x, y, 18, '#e3dfdf', '#c9bdbe', 0.7);
    material('grass', circle(x, y, 10, '#cce0af', '#cdc1b8'), 0.44);
    for (let i = 0; i < 10; i++)
      at(x, y, i * 36, () => rect(0, 14, 6, 6, '#f9f6e9', '#cdc6c9', 0.5, 2));
  }
  for (const [x, y] of [
    [333, 201],
    [319, 241],
    [205, 164],
    [667, 159],
    [313, 274],
    [698, 203],
    [228, 305],
    [141, 267],
    [498, 329],
    [104, 205],
    [610, 305],
  ])
    grove(x, y, 13, 8, 25, 3, ['#bdd693', '#eab8c9', '#f7c5d4']);
  const loop = 'M-9 448C99 432 140 399 201 353S420 334 459 275S522 215 584 188S677 109 707 -18';
  road(loop, 5.6, '#998ca8', '#dbd0e7');
  line(loop, '#ffffff', 2, [5, 4]);
  for (const [x, y] of [
    [528, 216],
    [201, 353],
    [125, 401],
    [659, 121],
  ])
    at(x, y, -25, () => rect(0, 0, 48, 12, '#aa9dbd', '#ffffff', 1.4, 3));
  for (let i = 0; i < 8; i++) rect(183 + i * 6, 164, 5, 13, i % 2 ? '#efb89d' : '#f8d9bd');
};
export default tokyo;
