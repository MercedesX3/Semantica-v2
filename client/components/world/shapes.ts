import { Shape, ShapeGeometry } from "three";

const poly = (points: number[][]) => {
  const s = new Shape();
  points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return s;
};

/** Someone in a long coat, seen from behind. About 1.7 units tall. */
export function walker() {
  const coat = poly([
    [-0.2, 0], [-0.17, 0.42], [-0.34, 0.5], [-0.25, 0.98], [-0.27, 1.26], [-0.2, 1.4], [-0.07, 1.46],
    [0.07, 1.46], [0.2, 1.4], [0.28, 1.24], [0.42, 0.86], [0.36, 0.82], [0.24, 1.02], [0.36, 0.46],
    [0.19, 0.42], [0.17, 0], [0.04, 0], [0.01, 0.4], [-0.03, 0],
  ]);
  const head = new Shape();
  head.absellipse(0.01, 1.61, 0.125, 0.155, 0, Math.PI * 2);
  const stick = poly([[0.4, 0.86], [0.44, 0.86], [0.58, 0], [0.545, 0]]);
  return new ShapeGeometry([coat, head, stick], 12);
}

/** A figure at the end of a landing, one arm out. */
export function landing() {
  const deck = [poly([[-9, 0], [2.3, 0], [2.3, -0.16], [-9, -0.16]])];
  for (const x of [-7.4, -5, -2.6, -0.2, 2]) deck.push(poly([[x, 0.05], [x + 0.16, 0.05], [x + 0.16, -3], [x, -3]]));
  const body = poly([
    [1.02, 0], [1.05, 0.8], [0.98, 1.3], [1.1, 1.44], [1.28, 1.44], [1.37, 1.37], [1.74, 1.27], [1.76, 1.19],
    [1.36, 1.2], [1.36, 0.8], [1.38, 0], [1.25, 0], [1.2, 0.72], [1.15, 0],
  ]);
  const head = new Shape();
  head.absellipse(1.2, 1.6, 0.115, 0.145, 0, Math.PI * 2);
  return new ShapeGeometry([...deck, body, head], 12);
}

/** A gaff-rigged boat; hull and sails are separate so sails can be white. */
export function hull() {
  return new ShapeGeometry([
    poly([[-1.5, 0.32], [-1.2, 0], [1.05, 0], [1.75, 0.46], [1.2, 0.34]]),
    poly([[0.1, 0.3], [0.16, 0.3], [0.13, 3.5], [0.1, 3.5]]),
  ]);
}
export function sails() {
  const main = new Shape();
  main.moveTo(0.05, 0.5);
  main.lineTo(-1.42, 0.62);
  main.quadraticCurveTo(-1.35, 1.7, -0.86, 2.86);
  main.lineTo(0.05, 3.25);
  main.closePath();
  const jib = new Shape();
  jib.moveTo(0.22, 3.1);
  jib.quadraticCurveTo(0.95, 1.6, 1.62, 0.56);
  jib.lineTo(0.24, 0.6);
  jib.closePath();
  return new ShapeGeometry([main, jib], 10);
}

/** A great house: centre block, pediment, two wings, chimneys. */
export function manor() {
  return new ShapeGeometry([
    poly([
      [-9, 0], [-9, 3.1], [-3, 3.1], [-3, 4.3], [-2, 4.3], [0, 5.3], [2, 4.3], [3, 4.3], [3, 3.1], [9, 3.1], [9, 0],
    ]),
    poly([[-8, 3.1], [-8, 4], [-7.4, 4], [-7.4, 3.1]]),
    poly([[7.4, 3.1], [7.4, 4], [8, 4], [8, 3.1]]),
    poly([[-4.6, 3.1], [-4.6, 4.1], [-4, 4.1], [-4, 3.1]]),
    poly([[4, 3.1], [4, 4.1], [4.6, 4.1], [4.6, 3.1]]),
  ]);
}
export function manorWindows() {
  const panes: Shape[] = [];
  for (let i = 0; i < 13; i += 1) {
    const x = -8.4 + i * 1.4;
    for (const [y, h] of [[0.5, 0.95], [1.95, 0.7]]) {
      if (i === 6 && y < 1) continue;
      panes.push(poly([[x - 0.24, y], [x + 0.24, y], [x + 0.24, y + h], [x - 0.24, y + h]]));
    }
  }
  panes.push(poly([[-0.4, 0], [0.4, 0], [0.4, 1.4], [-0.4, 1.4]]));
  return new ShapeGeometry(panes);
}

/** One butterfly wing, x from the spine outwards. */
export function wing() {
  const s = new Shape();
  s.moveTo(0, -0.32);
  s.quadraticCurveTo(0.16, -0.78, 0.5, -0.62);
  s.quadraticCurveTo(0.78, -0.4, 0.5, -0.06);
  s.quadraticCurveTo(1.12, 0.2, 0.98, 0.72);
  s.quadraticCurveTo(0.5, 0.78, 0, 0.18);
  s.closePath();
  return new ShapeGeometry(s, 6);
}
