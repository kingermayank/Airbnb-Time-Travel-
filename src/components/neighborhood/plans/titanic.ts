import type { Plan } from '../atlas';

const titanic: Plan = ({ material, ground, rect, circle, line, at, avenue }) => {
  ground('#94cbda');
  const wall = '#b38d6f',
    oak = '#ebc59d',
    linen = '#fff9ee',
    floor = '#f8ead7';
  rect(380, 253, 830, 328, '#faeee1', wall, 2);
  material('deck', rect(380, 253, 826, 313, '#f5dbbb', wall), 0.65);
  for (let y = 100; y <= 410; y += 4) line('M-2 ' + y + 'h770', '#edcca8', 0.52);
  const room = (x: number, y: number, w: number, h: number, color = floor) => {
    material('deck', rect(x, y, w, h, color, wall, 1.8, 0), 0.41);
    rect(x, y, w - 5, h - 5, '', '#d8b796', 0.6);
  };
  function bed(x: number, y: number, w: number) {
    rect(x, y, w, 19, linen, wall, 0.7);
    rect(x, y, w - 1, 12, '#f3d8bc');
    rect(x, y - 7, w - 3, 4, linen, wall, 0.36);
  }
  function table(x: number, y: number) {
    for (const i of [-6, 6])
      for (const j of [-6, 6]) circle(x + i, y + j, 2.7, '#cb9b77', wall, 0.4);
    circle(x, y, 7.7, linen, wall, 0.65);
    circle(x, y, 1.7, '#a7bc8f');
  }
  function steps(x: number, y: number) {
    rect(x, y, 22, 25, linen, wall);
    for (let i = 0; i < 8; i++) line('M' + (x - 11) + ' ' + (y - 10 + i * 3) + 'h22', wall, 0.68);
  }
  material('stone', rect(380, 253, 840, 230, '#fff7e9', wall, 2.4, 0), 0.33);
  for (let x = -13; x < 773; x += 28) {
    for (const y of [120, 386]) {
      if (Math.abs(x - 520) > 17) rect(x, y, 12, 20, '#faead7', '#cda983', 0.7, 2);
      circle(x, y === 120 ? 97 : 410, 2.3, '#ffffff', wall, 0.5);
    }
  }
  for (const y of [169, 337]) {
    for (let x = 283; x < 760; x += 53) {
      if (y === 169 && x > 526 && x < 655) continue;
      room(x, y, 53, 59);
      rect(x + 14, y - 10, 16, 24, '#f2dbc7', wall);
      rect(x + 14, y - 10, 10, 18, linen, wall, 0.45, 4);
      bed(x - 9, y - 5, 19);
      rect(x - 8, y + 17, 22, 8, oak, wall);
      line('M' + (x + 7) + ' ' + (y === 169 ? 198 : 308) + 'h9', '#fff7e9', 2.3);
    }
  }
  for (const y of [205, 301]) {
    line('M154 ' + y + 'H540', '#ead0b1', 7);
    line('M154 ' + y + 'H540', '#fcf4e5', 1, [1, 2]);
  }
  room(381, 253, 181, 82, '#faeddf');
  room(351, 254, 50, 78, '#f3d6b9');
  bed(351, 249, 26);
  for (const a of [332, 370]) rect(a, 249, 6, 8, linen, wall);
  room(452, 273, 35, 38);
  rect(451, 273, 12, 27, linen, wall, 1, 5);
  rect(425, 237, 12, 22, oak, wall);
  rect(407, 212, 13, 4, linen);
  for (const [a, b] of [
    [376, 258],
    [435, 265],
    [466, 253],
    [157, 274],
    [258, 296],
    [597, 281],
    [545, 224],
    [154, 321],
  ])
    rect(a, b, 8, 4, linen);
  for (const [a, b] of [
    [310, 229],
    [311, 274],
    [391, 237],
    [341, 278],
    [422, 283],
  ])
    rect(a, b, 19, 7, '#dbb193', '#bd9475', 0.7, 2);
  for (let x = 398; x < 432; x += 7) rect(x, 284, 4, 8, '#faf0dc', wall, 0.45, 1);
  rect(402, 262, 25, 26, '#edd5b1', '#cd9668');
  table(402, 262);
  room(208, 192, 68, 105, '#efe3c9');
  room(224, 274, 132, 40);
  for (let i = 0; i < 4; i++) rect(188 + i * 13, 159, 7, 29, oak, wall);
  rect(209, 193, 48, 16, linen, wall);
  avenue(189, 205, 230, 205, 10, 3, wall);
  room(74, 215, 148, 151, '#efe7cd');
  room(74, 332, 148, 69, '#f2dcc8');
  for (let x = 14; x < 138; x += 28) for (let y = 158; y < 289; y += 28) table(x, y);
  room(204, 332, 102, 69);
  for (const x of [32, 119, 170, 202, 234]) table(x, 333);
  rect(69, 330, 28, 19, '#a88167', wall, 1, 5);
  rect(69, 338, 24, 4, linen);
  room(598, 211, 96, 142, '#f5ddc3');
  room(510, 253, 61, 82);
  steps(520, 386);
  steps(248, 121);
  for (const x of [183, 210, 238, 268]) table(x, 273);
  for (const y of [230, 264]) {
    rect(510, y, 32, 13, oak, wall);
    avenue(497, y + 11, 523, y + 11, 8, 2.5, wall);
  }
  rect(599, 244, 72, 47, linen, wall, 1);
  for (const x of [576, 622]) steps(x, 244);
  for (let y = 0; y < 10; y++)
    line('M578 ' + (176 + y * 4) + 'q21 ' + y * 1.5 + ' 42 0', '#b8916c', 1.1);
  circle(599, 158, 11, linen, wall);
  circle(599, 158, 8, '#d7e3d2', wall);
  for (const a of [0, 90, 180, 270]) at(599, 246, a, () => rect(0, 11, 16, 2, oak));
  circle(599, 246, 10, oak, wall);
  circle(599, 246, 7, linen, wall);
  for (let x = 0; x < 780; x += 15) for (const y of [139, 367]) rect(x, y, 7, 2, linen);
};
export default titanic;
