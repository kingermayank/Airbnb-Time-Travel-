import type { Plan } from '../atlas';

const berlin: Plan = ({
  material,
  ground,
  path,
  district,
  at,
  clip,
  road,
  pond,
  rect,
  avenue,
  grove,
  circle,
  line,
}) => {
  ground('#eee8db');
  const roofs = ['#dcc5b2', '#e2bc9f', '#c8c4bb', '#d7cfc2', '#dcb295'];
  const blocks = (x: number, y: number, w: number, h: number, a: number) => {
    at(x, y, a, () => district(-w / 2, -h / 2, w, h, 48, 36, roofs, '#fffdf7', '#efebe1'));
  };
  blocks(360, 252, 980, 790, -11);
  clip('M-10 -10H487L409 241 191 261 194 206 21 216Z', () => blocks(238, 92, 620, 450, 3));
  clip('M467 -24L789 -24V530L475 521 403 250Z', () => blocks(616, 243, 532, 700, 11));
  clip('M-5 206L191 193 216 351 168 531H-5Z', () => blocks(89, 385, 402, 466, -6));
  const river = 'M-10 35 C113 12 135 129 263 104 S413 86 486 108 S629 61 782 107';
  pond(river, 38, '#9ccfda', '#e1e3d6');
  pond('M410 92Q536 219 632 86', 14, '#9ccfda', '#eae6d5');
  for (const d of [
    'M-7 278L191 261L380 251H492L589 269L779 175',
    'M242 -4L294 105 340 225 370 373 382 510',
    'M485 -9L457 125 405 250 451 373 538 527',
    'M375 251L434 194 678 222 777 311',
    'M112 -22L157 145 191 261 228 386 198 514',
    'M672 -10L615 178 589 269 547 411 574 515',
    'M-10 224L198 209L267 215 320 206 368 199 410 198',
    'M189 356L261 333 346 331 426 305 507 319 689 354 770 338',
  ])
    road(d, 5.1, '#d3cbb9', '#fffcf4');
  line('M-10 274L185 257L377 247H492L592 265', '#c89875', 1.5);
  line('M-10 274L185 257L377 247H492L592 265', '#fff', 0.8, [1, 5]);
  rect(377, 254, 54, 39, '#d1e0b5', '#fef9ee', 4);
  avenue(357, 240, 397, 240, 6, 2.3);
  avenue(357, 267, 397, 267, 6, 2.3);
  circle(377, 254, 8, '#a6d7db', '#fff3d4', 3);
  rect(497, 252, 50, 30, '#eee0ca', '#fff', 3);
  avenue(478, 261, 517, 261);
  path('M464 116Q521 145 600 109Q563 153 530 157Q495 156 464 116Z', '#cadbae', '#f7f2e5', 1.3);
  road('M511 77V144L502 203', 3.2, '#bfbab0');
  avenue(517, 148, 541, 144, 5, 1.8);
  rect(510, 132, 65, 22, '#f0e9d8', '#c3b7a1');
  rect(511, 133, 50, 12, '#c2bbb4');
  rect(511, 73, 33, 24, '#cbc7bb', '#f5eddc', 2);
  circle(511, 73, 10, '#99beb1', '#fdf7ed');
  for (const [x, y] of [
    [324, 245],
    [292, 353],
    [124, 260],
    [260, 267],
    [315, 183],
    [410, 305],
  ])
    at(x, y, -11, () => {
      material('roofs', rect(0, 0, 36, 24, '#e7bba2', '#f9eed9', 1.4), 0.52);
      rect(0, 0, 22, 13, '#e4e8cd');
      grove(0, 0, 8, 4, 7, 2.2);
    });
  const rail = 'M-27 430C143 495 353 512 507 478S619 455 778 405';
  road(rail, 4.5, '#8e867e', '#c7bcb2');
  line(rail, '#fff6ed', 2.6, [5, 5]);
};
export default berlin;
