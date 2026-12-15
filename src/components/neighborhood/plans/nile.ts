import type { Plan } from '../atlas';

const nile: Plan = ({
  material,
  ground,
  path,
  clip,
  at,
  texture,
  outline,
  hill,
  line,
  pond,
  road,
  grove,
  rect,
  avenue,
  random,
}) => {
  ground('#f5e1ba', 'sand');
  hill(36, 260, 140, 176, ['#f4dcaf', '#f0d6a9', '#ebcc9b', '#eac695'], '#ffeed4', 2, 0.12);
  for (let n = 0; n < 8; n++) line('M-10 ' + (347 + n * 9) + 'q148 42 245 -49', '#d8b585', 0.6);
  const fields = 'M288 -15Q252 61 282 126T263 202L241 251Q242 304 219 349T284 523H800V-15Z';
  path(fields, '#e0e5af', '#d9cf93', 2);
  clip(fields, () => {
    at(210, -18, -9, () => {
      for (let i = -2; i < 12; i++)
        for (let j = -1; j < 20; j++) {
          const x = i * 48,
            y = j * 33;
          const crop = rect(
            x,
            y,
            46,
            31,
            ['#c2d58a', '#dee397', '#cbdf99', '#e6dfa4', '#b8d487'][Math.floor(random() * 5)]
          );
          material('grass', crop, 0.25);
          if (random() < 0.16) texture('orchard', crop);
          else
            for (let k = -13; k < 14; k += 3)
              line('M' + (x - 22) + ' ' + (y + k) + 'h44', '#fff9c05c', 0.58);
        }
    });
    pond(
      'M287 0L322 184 336 265 308 359 357 518M625 -8L639 153 604 283 608 520',
      3,
      '#8fcace',
      '#e9ecc7'
    );
  });
  const river =
    'M467 -19C469 112 538 139 546 226S505 360 397 524L520 521C557 402 636 280 581 168S570 40 539 -25Z';
  path(river, '#81cce0', '#ecf0c4', 5);
  pond('M554 233Q541 302 476 399', 40, '#81cce0', '#81cce0');
  texture('water', river, 0.7);
  const reed = outline(549, 311, 17, 34, 4, 0.16);
  path(reed, '#c5d891', '#f6e5af', 2);
  texture('marsh', reed);
  pond('M272 268Q334 243 382 272T547 234', 9, '#77cad9', '#f1efbd');
  for (const d of [
    'M-6 197L152 228 190 242 289 256 339 253 379 242 449 224 493 213',
    'M300 23L316 173 355 233 362 285 308 323 309 354 364 384 402 428 352 516',
    'M285 260L303 326 256 398 187 449',
    'M285 260L313 236 362 225 389 211 419 183 405 78 420 0',
    'M362 285 Q413 278 455 231L474 228',
    'M607 311L667 203L755 220',
  ])
    road(d, 2.4, '#d8c18b', '#fff1d1');
  for (const [x, y] of [
    [316, 173],
    [379, 242],
    [402, 428],
    [285, 260],
    [493, 213],
    [204, 243],
    [362, 223],
    [397, 251],
    [389, 211],
    [474, 228],
  ]) {
    rect(x, y, 31, 21, '#f6e5b9', '#dbc18e');
    for (let i = -2; i <= 2; i++)
      for (const j of [-1, 1]) rect(x + i * 5.5, y + j * 6, 4.8, 6, '#deb982', '#b89060', 0.5);
  }
  for (const [x, y, r] of [
    [152, 228, 56],
    [108, 282, 26],
    [82, 312, 17],
  ]) {
    rect(x, y, r + 10, r + 10, '#fbebc6', '#dec493', 1);
    rect(x, y, r, r, '#ebc48a', '#be9a63', 1);
    for (const s of [-1, 1])
      line('M' + (x - r / 2) + ' ' + (y + (r * s) / 2) + 'l' + r + ' ' + -r * s, '#fff2ca', 1);
    rect(x, y, r / 2, r / 2, '', '#f8dba5', 0.72);
  }
  for (const [x, y] of [
    [307, 355],
    [419, 183],
    [475, 279],
    [322, 329],
    [356, 223],
    [395, 209],
    [610, 212],
    [477, 117],
    [372, 390],
    [328, 334],
  ])
    grove(x, y, 18, 11, 43, 2.2);
  line('M502 215L535 215M529 212V218', '#c29969', 2.6);
  avenue(380, 237, 461, 217, 6, 1.65);
  rect(367, 272, 17, 9, '#86d5e2', '#fff4ce');
};
export default nile;
