import type { Plan } from '../atlas';

const atlantis: Plan = ({
  material,
  ground,
  texture,
  path,
  outline,
  circle,
  rect,
  at,
  road,
  avenue,
  grove,
  line,
  random,
}) => {
  ground('#78cfd4', 'water');
  const x = 377,
    y = 238;
  const sand = '#faf1dc',
    salmon = '#edbd96',
    stone = '#e0c9a4',
    green = '#cbe2ae';
  // Build the two street rings around the same centre as the canal banks.
  for (const [r, fill] of [
    [327, '#92dedb'],
    [311, sand],
    [292, '#f4e7cf'],
    [249, '#88d6ce'],
    [239, '#66c6c7'],
    [202, '#93dfd9'],
    [193, sand],
    [179, '#e7ebcf'],
    [154, sand],
    [146, '#9fdfd2'],
    [136, '#6bcdca'],
    [115, '#9de1d6'],
    [108, sand],
    [98, green],
  ] as const) {
    const ring = circle(x, y, r, fill, '#ffffffa6', 0.9);
    if ([327, 249, 239, 202, 146, 136, 115].includes(r)) material('water', ring, 0.48);
    else material('stone', ring, 0.36);
  }
  texture('meadow', circle(x, y, 97, green));
  for (const r of [303, 299, 258, 192, 186, 155, 111, 107, 100, 93])
    circle(x, y, r, '', '#fffbecdd', 0.8);
  for (const r of [300, 260, 187, 153, 102, 86])
    circle(x, y, r, '', r === 86 ? '#fff9e7' : '#d8bd95', r === 86 ? 3 : 0.75);
  for (let i = 0; i < 48; i++)
    at(x, y, i * 7.5, () => {
      rect(0, -303, 35, 3, '#fffdf2');
      if (i % 3 === 0) rect(0, -278, 4, 54, '#fffdf2');
      for (const a of [-11, 0, 11]) {
        material('roofs', rect(a, -290, 9, 10 + random() * 4, '#f2cfb3', stone, 0.35), 0.44);
        rect(a, -267, 9, 12, i % 3 === 0 ? '#fff7ed' : '#efbe99', stone, 0.4);
      }
      for (const a of [-11, 0, 11])
        line('M' + (a - 4) + ' -290h8 M' + (a - 4) + ' -267h8', '#fbebd7', 0.62);
      rect(0, -279, 7, 6, '#d7e6bd');
      for (const s of [-305, -255, -185, -157, -104])
        circle(5, s, 1.9, i % 3 ? '#8cb875' : '#73b397');
      if (i % 3 === 0) rect(0, -320, 3, 19, stone);
      if (i % 12 !== 0) {
        material(
          i % 4 === 1 ? 'forest' : 'roofs',
          rect(0, -171, 18, 16, i % 4 === 1 ? '#b3d697' : '#f8ddc5', stone, 0.55),
          0.45
        );
        rect(0, -171, 10, 9, i % 4 === 1 ? green : sand);
      }
    });
  // Plant the arc between the villa gardens and the inner quays.
  for (const [a, b, w, h] of [
    [328, 185, 15, 10],
    [350, 169, 11, 6],
    [399, 171, 14, 10],
    [444, 212, 10, 17],
    [307, 216, 10, 11],
    [447, 260, 8, 13],
    [338, 299, 15, 8],
    [392, 307, 20, 7],
  ]) {
    material('forest', path(outline(a, b, w, h, a, 0.14), '#accf86', '#f4edc7', 0.65), 0.52);
  }
  for (const a of [0, 90, 180, 270])
    at(x, y, a, () => {
      for (const z of [15, 26, 37, 48, 59, 70])
        at(0, 0, z, () => {
          const hedge = rect(0, -80, 11, 6, '#a5ca80', '#f4efc9', 0.55, 2.5);
          material('forest', hedge, 0.47);
          avenue(-3, -80, 3, -80, 3, 1.16, '#84ab64');
        });
    });
  for (const a of [0, 90, 180, 270])
    at(x, y, a, () => {
      road('M0 -80V-334', 7.5, '#c8ae8d', '#fffdf4');
      for (const [a, b] of [
        [-148, -108],
        [-248, -194],
      ]) {
        for (let z = a; z < b; z += 3.25) line('M-3.5 ' + z + 'h7', '#e0c8a7', 0.45);
        for (let z = a; z < b; z += 8)
          for (const i of [-1, 1]) circle(i * 4, z, 0.88, '#e9c692', '#fff8d5', 0.27);
      }
      for (const b of [-235, -206, -142, -113]) rect(0, b, 14, 3, '#e1cba5');
      for (const i of [-1, 1]) {
        avenue(8 * i, -74, 8 * i, -98, 6);
        avenue(13 * i, -185, 13 * i, -157, 6, 2.2);
      }
      circle(0, -170, 16, sand, stone);
      circle(0, -170, 10, '#fffdf6', '#deb480', 1.8);
      circle(0, -170, 5, '#82d2d0', '#e7b988');
    });
  for (const [a, b] of [
    [326, 179],
    [361, 167],
    [408, 170],
    [455, 213],
    [307, 221],
    [448, 266],
    [337, 295],
    [391, 309],
    [558, 52],
    [196, 448],
    [585, 77],
    [118, 123],
    [657, 320],
  ])
    grove(a, b, 15, 12, 24, 3.4);
  for (const [a, b] of [
    [327, 169],
    [423, 213],
    [305, 264],
    [395, 196],
    [448, 236],
    [362, 294],
    [421, 289],
    [580, 252],
    [358, 405],
    [388, 399],
  ])
    grove(a, b, 10, 7, 23, 1.85, ['#78ad68', '#dfaecf', '#a8c477']);
  for (const [a, b, w, h] of [
    [328, 251, 18, 11],
    [356, 253, 21, 15],
    [410, 192, 12, 7],
    [332, 212, 10, 13],
    [356, 282, 16, 10],
    [437, 249, 11, 7],
  ]) {
    const court = rect(a, b, w, h, '#bdd88e', '#faf5dc', 1.4, 2);
    texture('orchard', court, 0.92);
    rect(a, b, w * 0.66, h * 0.54, '#cfe09e', '#ededa6', 0.64, 1.2);
    avenue(a - w * 0.28, b, a + w * 0.28, b, 4, 1.2, '#7ead6b');
  }
  // Link both bridges, the two quays, garden courts and the pool.
  road('M302 265Q329 265 342 265H385 M377 324V153 M291 238H463', 3.25, stone);
  road(
    'M312 293L342 265 341 208Q346 177 377 181T431 184L442 238Q466 259 426 269 M332 165Q304 196 308 222L302 265 M426 269L444 292M426 269L419 288Q395 286 377 296Q341 313 331 273L329 265 M350 183L343 159 M415 237V160',
    1.62,
    stone
  );
  for (const [x, y] of [
    [342, 265],
    [377, 265],
    [341, 238],
    [377, 238],
    [415, 238],
    [377, 181],
    [377, 296],
  ]) {
    circle(x, y, 3.3, '#fffbef', stone, 0.46);
    circle(x, y, 1.45, '#efc397', '#f8e2c3', 0.4);
  }
  for (const a of [362, 368, 374, 380, 386, 392, 398]) line('M' + a + ' 132v17', '#f7f1df', 0.35);
  rect(389, 214, 72, 31, '#fffdf6', stone, 1, 2);
  material('roofs', rect(390, 214, 35, 19, salmon, stone), 0.65);
  for (const a of [358, 421]) {
    material('roofs', rect(a, 217, 13, 36, '#e8b899', stone), 0.6);
    line('M' + a + ' 199v36', '#ffecd5', 0.74);
    for (const b of [204, 228]) rect(a, b, 12, 4, '#f8d4b7', stone, 0.5);
  }
  for (let a = 374; a <= 405; a += 2.8) line('M' + a + ' 205v18', '#ffe4c5', 0.45);
  for (const b of [242, 286]) avenue(381, b, 425, b, 5, 1.68);
  avenue(349, 234, 425, 234, 5, 1.3, '#bda982');
  rect(404, 265, 44, 25, sand, stone, 1);
  material('water', rect(404, 265, 36, 17, '#8bdadc', '#58babe', 0.7), 0.62);
  circle(302, 265, 11, sand, stone);
  circle(302, 265, 7, '#8ad9d3', '#e4bb82');
  material('stone', rect(193, 219, 69, 47, sand, stone, 1, 12), 0.45);
  for (let j = 0; j < 8; j++) rect(200 + j * 3, 217, 1.95, 14, '#fff9ef', '#d8b994', 0.45);
  avenue(166, 201, 216, 201, 7);
  avenue(166, 233, 216, 233, 7);
  rect(179, 216, 35, 28, '#fffcf2', stone, 1);
  material('roofs', rect(179, 216, 25, 15, salmon, stone), 0.64);
  circle(575, 222, 26, sand, stone);
  circle(580, 219, 17, '#fff8e6', stone);
  material('roofs', circle(580, 219, 10, '#efc493', stone), 0.58);
  for (const a of [43, 710])
    for (const b of [183, 207, 251, 270, 282, 295, 315])
      line('M' + a + ' ' + b + 'h' + (a < 200 ? 45 : -45), '#e2c5a5', 3);
};
export default atlantis;
