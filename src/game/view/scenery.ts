/** Everything in the lake that is not a fish. Pure canvas, painted from reference photos. */
import { WATER_Y, WORLD } from '../rules/config';
import { blob, fill, line, scatter } from './species';
import { BLEED } from './viewport';


type Ctx = CanvasRenderingContext2D;

const gradient = (c: Ctx, y0: number, y1: number, ...stops: string[]) => {
  const g = c.createLinearGradient(0, y0, 0, y1);
  stops.forEach((colour, i) => g.addColorStop(i / (stops.length - 1), colour));
  return g;
};

/** A mountain side with a jagged crest, shaded gullies and, lower down, pine trees. */
function ridge(c: Ctx, width: number, seed: number, crest800: [number, number][], colours: [string, string], trees: number) {
  const r = scatter(seed);
  const LEFT = -BLEED.x;
  const RIGHT = width + BLEED.x;
  const crest = crest800.map(([x, y]): [number, number] => [(x * width) / WORLD.width, y]);
  const points: [number, number][] = [];
  for (let i = 0; i < crest.length - 1; i++) {
    const [x0, y0] = crest[i];
    const [x1, y1] = crest[i + 1];
    for (let k = 0; k < 6; k++) points.push([x0 + ((x1 - x0) * k) / 6, y0 + ((y1 - y0) * k) / 6 + (k ? (r() - 0.5) * 6 : 0)]);
  }
  points.push(crest.at(-1)!);
  // Beyond the play area the slopes roll on, mirrored from the middle.
  const side = points.filter((_, i) => i % 3 === 0);
  const before = side.filter(([x]) => x > 0 && x <= Math.min(BLEED.x, width)).map(([x, y]): [number, number] => [-x, y]).reverse();
  const after = side.filter(([x]) => x < width && x >= Math.max(0, width - BLEED.x)).map(([x, y]): [number, number] => [2 * width - x, y]).reverse();
  points.unshift(...before);
  points.push(...after);
  const d = `M${LEFT} ${WATER_Y} ${points.map(([x, y]) => `L${x} ${y}`).join(' ')} L${RIGHT} ${WATER_Y} Z`;
  fill(c, d, gradient(c, 20, WATER_Y, ...colours));
  c.save();
  c.clip(new Path2D(d));
  for (let i = 0; i < 130; i++) {
    const [x, y] = points[Math.floor(r() * points.length)];
    const lean = (r() - 0.5) * 40;
    line(c, `M${x} ${y} q${lean * 0.3} ${12 + r() * 14} ${lean} ${30 + r() * 40}`, r() < 0.5 ? 'rgba(255,255,220,0.07)' : 'rgba(5,30,40,0.11)', 2 + r() * 4);
  }
  for (let i = 0; i < trees * 2.4; i++) {
    const x = LEFT + r() * (RIGHT - LEFT);
    const y = WATER_Y - r() * r() * 34;
    const h = 4 + r() * 8;
    fill(c, `M${x - h * 0.36} ${y} L${x} ${y - h} L${x + h * 0.36} ${y} Z`, r() < 0.5 ? '#1e4a2c' : '#2d6236');
  }
  c.restore();
}

export function paintSky(c: Ctx, width: number = WORLD.width) {
  const LEFT = -BLEED.x;
  const RIGHT = width + BLEED.x;
  c.fillStyle = gradient(c, 0, WATER_Y, '#1f63b8', '#5ea6e2', '#cfeafc');
  c.fillRect(LEFT, -BLEED.top, RIGHT - LEFT, WATER_Y + BLEED.top);
  const r = scatter(3);
  // Thin high cloud.
  for (let i = 0; i < 180; i++) {
    const x = LEFT + r() * (RIGHT - LEFT);
    const y = 46 - r() * r() * 420;
    blob(c, x, y, 20 + r() * 50, 0.8 + r() * 2, `rgba(255,255,255,${0.08 + r() * 0.2})`, -0.12);
  }
  ridge(c, width, 11, [[0, 66], [110, 50], [230, 76], [330, 52], [420, 44], [520, 70], [640, 56], [800, 60]], ['#7fa6c8', '#b4d0e2'], 0);
  ridge(c, width, 29, [[0, 26], [70, 34], [190, 72], [300, 94], [430, 92], [540, 66], [690, 30], [800, 42]], ['#24563f', '#4f8a5a'], 130);
  ridge(c, width, 47, [[0, 84], [140, 92], [260, 82], [380, 102], [500, 90], [620, 94], [720, 80], [800, 90]], ['#63a24a', '#3d7a3a'], 190);
  c.save();
  c.scale(width / WORLD.width, 1);
  line(c, 'M20 108 C90 96 120 104 150 98 C176 93 196 100 214 95 M560 104 C600 96 626 104 660 94', 'rgba(236,222,186,0.8)', 1.6);
  c.restore();
}

/** A branching coral: each limb splits into two or three shorter ones. */
function branches(c: Ctx, x: number, y: number, length: number, angle: number, width: number, colour: string, tip: string, r: () => number, depth: number) {
  const nx = x + Math.cos(angle) * length;
  const ny = y + Math.sin(angle) * length;
  line(c, `M${x} ${y} L${nx} ${ny}`, colour, width);
  if (depth === 0) return void blob(c, nx, ny, width * 0.6, width * 0.6, tip);
  for (let i = 0; i < 2 + (r() < 0.4 ? 1 : 0); i++) {
    branches(c, nx, ny, length * (0.66 + r() * 0.2), angle + (r() - 0.5) * 1.5, width * 0.72, colour, tip, r, depth - 1);
  }
}

/** A rounded coral head covered in knobs. */
function head(c: Ctx, x: number, y: number, rx: number, ry: number, dark: string, light: string, r: () => number) {
  blob(c, x, y, rx, ry, dark);
  for (let i = 0; i < rx * 3; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * 0.94;
    const px = x + Math.cos(a) * rx * d;
    const py = y + Math.sin(a) * ry * d;
    blob(c, px, py, 2.4, 2, dark);
    blob(c, px - 0.5, py - 0.8, 1.6, 1.2, light);
  }
}

export function rock(c: Ctx, x: number, y: number, size: number, seed: number) {
  const r = scatter(seed);
  const d = `M${x - size} ${y} C${x - size} ${y - size * 0.7} ${x - size * 0.3} ${y - size * (0.7 + r() * 0.3)} ${x} ${y - size * 0.66} C${x + size * 0.5} ${y - size * 0.82} ${x + size} ${y - size * 0.4} ${x + size} ${y} Z`;
  fill(c, d, gradient(c, y - size, y, '#8d8a72', '#4a5350', '#232f36'));
  c.save();
  c.clip(new Path2D(d));
  for (let i = 0; i < size * 4; i++) blob(c, x + (r() - 0.5) * size * 2, y - r() * size, 0.8 + r() * 1.8, 0.6 + r(), ['rgba(190,180,140,0.5)', 'rgba(20,30,34,0.5)', 'rgba(150,80,130,0.45)', 'rgba(90,130,90,0.5)'][Math.floor(r() * 4)]);
  c.restore();
}

/** Five tapering arms. `pale` draws the pink-spotted star, otherwise the knobbed red one. */
export function starfish(c: Ctx, x: number, y: number, size: number, turn: number, pale: boolean) {
  c.save();
  c.translate(x, y);
  c.scale(1, 0.72);
  c.rotate(turn);
  let d = '';
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const at = (angle: number, radius: number) => `${Math.cos(angle) * radius} ${Math.sin(angle) * radius}`;
    d += `${i ? 'L' : 'M'}${at(a - 0.63, size * 0.34)} Q${at(a - 0.14, size * 0.6)} ${at(a - 0.07, size)} Q${at(a, size * 1.09)} ${at(a + 0.07, size)} Q${at(a + 0.14, size * 0.6)} ${at(a + 0.63, size * 0.34)} `;
  }
  fill(c, `${d}Z`, pale ? '#ff7a14' : '#b0321c', pale ? '#b84a08' : '#6a1608', 1);
  const r = scatter(pale ? 9 : 13);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    for (let k = 1; k <= 7; k++) {
      const radius = (k / 7.6) * size;
      for (const side of [-1, 0, 1]) {
        const off = side * (1 - k / 8) * size * 0.17 + (r() - 0.5);
        const px = Math.cos(a) * radius - Math.sin(a) * off;
        const py = Math.sin(a) * radius + Math.cos(a) * off;
        const dot = size * 0.055 * (1.2 - k / 12);
        blob(c, px, py, dot, dot, pale ? (side ? '#f2b4e0' : '#ffd9f2') : side ? '#d8d6de' : '#ffb21c');
      }
    }
  }
  c.restore();
}

export function paintDeep(c: Ctx, width: number = WORLD.width, height: number = WORLD.height) {
  const LEFT = -BLEED.x;
  const RIGHT = width + BLEED.x;
  /** Places something drawn for the wide lake at the same spot across this one. */
  const at = (x: number) => (x * width) / WORLD.width;
  const floor = height - WATER_Y;
  const bottom = floor + BLEED.bottom;
  c.fillStyle = gradient(c, 0, floor, '#2fb8c8', '#137c9e', '#0a527a', '#062c4c');
  c.fillRect(LEFT, 0, RIGHT - LEFT, bottom);
  const r = scatter(17);
  // A distant reef, lost in the blue.
  for (const [base, spread, colour] of [[floor - 66, 90, 'rgba(10,66,98,0.45)'], [floor - 40, 60, 'rgba(8,52,78,0.6)']] as const) {
    for (let x = LEFT; x < RIGHT; x += 22) {
      const slope = Math.min(1.3, Math.abs(x - width / 2) / (width / 2));
      blob(c, x, base - slope * spread * r() + 26, 18 + r() * 24, 12 + r() * 30 * slope + r() * 8, colour);
    }
    c.fillStyle = colour;
    c.fillRect(LEFT, base + 26, RIGHT - LEFT, floor - base);
  }
  // Pale sand with ripples of light.
  const sand = `M${LEFT} ${bottom} L${LEFT} ${floor - 30} C-380 ${floor - 14} -180 ${floor - 52} 0 ${floor - 30} C${at(120)} ${floor - 46} ${at(220)} ${floor - 20} ${at(360)} ${floor - 28} C${at(500)} ${floor - 36} ${at(620)} ${floor - 18} ${width} ${floor - 38} C${width + 180} ${floor - 20} ${width + 380} ${floor - 50} ${RIGHT} ${floor - 26} L${RIGHT} ${bottom} Z`;
  fill(c, sand, gradient(c, floor - 44, floor + 60, '#b9d3cc', '#8da59e', '#3c525c'));
  c.save();
  c.clip(new Path2D(sand));
  for (let i = 0; i < 190; i++) {
    const x = LEFT + r() * (RIGHT - LEFT);
    const y = floor - r() * 36 + r() * r() * 80;
    line(c, `M${x} ${y} q${8 + r() * 10} ${-4} ${18 + r() * 18} ${r() * 3}`, 'rgba(235,255,250,0.3)', 1 + r() * 1.5);
  }
  for (let i = 0; i < 1500; i++) blob(c, LEFT + r() * (RIGHT - LEFT), floor - 34 + r() * r() * 160, 0.5 + r() * 1.4, 0.5 + r(), r() < 0.5 ? 'rgba(255,248,225,0.55)' : 'rgba(46,56,60,0.45)');
  c.restore();

  // Rock and coral walls just outside the play area, and more beyond them.
  for (const side of [-1, 1]) {
    const edge = side < 0 ? 0 : width;
    for (const [out, up, size, seed] of [[34, -8, 70, 31], [150, -4, 92, 33], [300, -10, 66, 35], [430, -2, 100, 37]] as const) {
      rock(c, edge + side * out, floor + up, size, seed + side);
      branches(c, edge + side * (out - 20), floor - size * 0.6, 20, -1.57 - side * 0.2, 8, out % 4 ? '#c24c8a' : '#d06a2c', '#ffd0a0', r, 3);
      head(c, edge + side * (out + 40), floor - 24, 30, 19, '#6e3a5a', '#c87aa0', r);
    }
  }

  // The reef: banks at both sides, a few pieces in the open.
  rock(c, at(40), floor - 4, 62, 5);
  rock(c, at(760), floor - 6, 70, 8);
  rock(c, at(640), floor - 3, 30, 12);
  rock(c, at(238), floor - 2, 26, 19);
  branches(c, at(30), floor - 38, 18, -1.7, 7, '#c99a3c', '#f4dd8a', r, 3);
  branches(c, at(84), floor - 14, 13, -1.4, 5, '#c24c8a', '#ffb3dc', r, 3);
  branches(c, at(772), floor - 42, 20, -1.5, 7, '#d06a2c', '#ffc27a', r, 3);
  branches(c, at(712), floor - 14, 12, -1.8, 5, '#8c5cc8', '#d9bcff', r, 3);
  branches(c, at(236), floor - 18, 9, -1.55, 4, '#c8b25a', '#fff0ac', r, 3);
  head(c, at(66), floor - 30, 24, 17, '#8a4a2c', '#d08a56', r);
  head(c, at(742), floor - 36, 30, 20, '#8e2c58', '#e4719c', r);
  head(c, at(650), floor - 26, 20, 13, '#6e5a2a', '#c4aa5c', r);
  head(c, at(130), floor - 12, 18, 10, '#35685c', '#76bca2', r);
  starfish(c, at(528), floor - 12, 17, -0.3, false);
  starfish(c, at(188), floor - 10, 14, 0.5, true);
  starfish(c, at(752), floor - 56, 12, 0.9, true);
}

export const BOAT = { width: 176, height: 66, waterline: 46 };

/** An old wooden rowboat: weathered white sides, red bottom. */
export function paintBoat(c: Ctx) {
  const hull = 'M4 24 C50 36 126 36 174 20 C168 40 158 58 138 62 L44 62 C24 58 10 42 4 24 Z';
  fill(c, hull, gradient(c, 22, 62, '#fbf4e4', '#e6dcc4', '#b9ad93'));
  c.save();
  c.clip(new Path2D(hull));
  fill(c, 'M0 45 C60 52 120 52 176 42 L176 66 L0 66 Z', gradient(c, 44, 62, '#d8402c', '#8e1f16'));
  line(c, 'M0 44 C60 51 120 51 176 41', '#6b1a12', 1.6);
  for (const y of [34, 40, 52]) line(c, `M4 ${y - 5} C60 ${y + 5} 120 ${y + 5} 174 ${y - 9}`, 'rgba(90,70,45,0.35)', 0.9);
  const r = scatter(21);
  for (let i = 0; i < 90; i++) blob(c, r() * 176, 28 + r() * 34, 0.4 + r() * 2.2, 0.3 + r() * 0.8, r() < 0.6 ? 'rgba(150,96,50,0.45)' : 'rgba(255,255,255,0.6)');
  for (const x of [30, 56, 120, 146]) line(c, `M${x} 30 L${x + 2} 60`, 'rgba(90,70,45,0.3)', 0.8);
  c.restore();
  line(c, hull, '#4a2a18', 1.6);
  // Wooden rail.
  line(c, 'M4 24 C50 36 126 36 174 20', '#5a3018', 5);
  line(c, 'M5 23 C50 35 126 35 173 19', '#b97a45', 2);
  // Bait crate, outboard bracket and oar.
  fill(c, 'M24 14 h22 v17 h-22 Z', gradient(c, 14, 31, '#c99a5c', '#8a6233'), '#5a3c1c', 1.2);
  line(c, 'M24 20 h22 M24 26 h22', '#6e4a24', 1);
  line(c, 'M118 30 L168 52', '#8a5a32', 3);
  fill(c, 'M162 46 q12 2 12 12 q-10 2 -16 -8 Z', '#a9744a', '#5a3018', 1);
}

export const FISHER = { width: 44, height: 56 };

/** The fisher, drawn without arms or rod; those move and are drawn each frame. */
export function paintFisher(c: Ctx) {
  fill(c, 'M10 56 C8 36 12 26 22 26 C32 26 36 36 34 56 Z', gradient(c, 26, 56, '#3f6c8c', '#1f3d57'), '#132a3c', 1.2);
  fill(c, 'M13 56 C12 40 14 30 19 28 L21 56 Z M31 56 C32 40 30 30 25 28 L23 56 Z', '#b98a3a', '#6b4a16', 0.8);
  fill(c, 'M14 46 h6 v5 h-6 Z M25 46 h6 v5 h-6 Z', '#8a6226');
  fill(c, 'M19 22 h7 v6 h-7 Z', '#b9805a');
  blob(c, 22, 17, 9.5, 10, '#d99a70');
  fill(c, 'M13 17 C13 28 22 30 28 26 C31 24 31 20 31 19 C27 24 19 24 17 17 Z', '#5a4636');
  blob(c, 26, 16, 1.3, 1.6, '#141a20');
  line(c, 'M23.5 13 l5 -0.6', '#4a3628', 1.3);
  line(c, 'M30 17 q2 3 -1 4', '#9a6444', 1.2);
  blob(c, 22, 10, 19, 4, '#8a6a38');
  fill(c, 'M11 10 C11 -2 33 -2 33 10 Z', gradient(c, 1, 10, '#c9a45c', '#96763c'), '#5c4420', 1);
  line(c, 'M11.5 8.5 C18 10 27 10 32.5 8.5', '#3a5a3c', 2.6);
}

export const PEARL = { width: 48, height: 40 };

function scallop(c: Ctx, hinge: number, lip: number, inner: boolean) {
  const up = lip < hinge;
  let d = `M24 ${hinge}`;
  const ribs = 9;
  for (let i = 0; i <= ribs; i++) {
    const t = i / ribs;
    const x = 2 + t * 44;
    const y = hinge + (lip - hinge) * (0.45 + 0.55 * Math.sin(Math.PI * t));
    d += i ? ` Q${x - 2.4} ${y + (up ? -3 : 3)} ${x} ${y}` : ` L${x} ${y}`;
  }
  d += ' Z';
  fill(c, d, gradient(c, Math.min(hinge, lip), Math.max(hinge, lip), ...(inner ? ['#fffaf2', '#e9dccb'] : ['#efe2d0', '#b89a74'])), '#b88a3e', 1.3);
  for (let i = 1; i < ribs; i++) {
    const t = i / ribs;
    line(c, `M24 ${hinge} L${2 + t * 44} ${hinge + (lip - hinge) * (0.45 + 0.55 * Math.sin(Math.PI * t))}`, 'rgba(160,120,70,0.35)', 0.8);
  }
}

/** An open scallop shell with a pearl. */
export function paintPearl(c: Ctx) {
  scallop(c, 29, 2, true);
  scallop(c, 29, 39, false);
  blob(c, 24, 30, 17, 4.5, '#f6ecdd');
  const g = c.createRadialGradient(21, 21, 1, 24, 25, 10);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.5, '#f4eee6');
  g.addColorStop(1, '#b9a8b4');
  blob(c, 24, 25, 8.5, 8.5, g);
  blob(c, 20.5, 21.5, 2.4, 1.8, '#ffffff', -0.6);
}

export const BOOT = { width: 46, height: 42 };

/** A worn black leather boot with laces. */
export function paintBoot(c: Ctx) {
  const leather = 'M9 4 L27 3 C28 12 26 18 29 22 C34 26 44 26 44 33 C44 36 41 37 38 37 L8 37 C5 30 8 24 7 18 Z';
  fill(c, leather, gradient(c, 3, 37, '#4a443e', '#221e1b', '#100e0d'), '#070605', 1.4);
  fill(c, 'M7 37 L42 37 C42 40 40 41 37 41 L24 41 L22 39.500 L18 41 L9 41 C7 40 7 39 7 37 Z', '#0c0a09');
  for (let x = 11; x < 40; x += 4) line(c, `M${x} 38 v2`, '#4a4038', 1);
  line(c, 'M8 36 L43 35', '#8a7458', 0.8);
  line(c, 'M7.5 9 L27.500 8', '#776a5c', 1);
  for (const y of [13, 18, 23]) {
    line(c, `M19 ${y} l10 3 M29 ${y} l-10 3`, '#b9aa92', 1);
    blob(c, 19, y, 1.1, 1.1, '#c8a86a');
    blob(c, 29, y + 1, 1.1, 1.1, '#c8a86a');
  }
  line(c, 'M25 11 q9 -4 8 6 M25 11 q10 2 5 12', '#1a1614', 1.6);
  // Scuffs and highlights.
  const r = scatter(8);
  for (let i = 0; i < 40; i++) blob(c, 28 + r() * 15, 27 + r() * 8, 0.4 + r() * 1.6, 0.3 + r() * 0.7, 'rgba(190,160,120,0.45)');
  line(c, 'M11 8 C10 18 12 26 11 33', 'rgba(255,255,255,0.18)', 2.4);
}

export const HOOK = { width: 16, height: 30, bendY: 22 };

/** A steel J hook: eye, shank, bend and barb. The point of contact is in the bend. */
export function paintHook(c: Ctx) {
  const shape = 'M9 7 L9 20 C9 29 2 29 2 21 L2 17';
  for (const [colour, width] of [['#1b2228', 3.6], ['#c9d3da', 2.2], ['#ffffff', 0.7]] as const) {
    line(c, shape, colour, width);
    line(c, 'M2 17 L5.500 21.500', colour, width * 0.75);
    c.strokeStyle = colour;
    c.lineWidth = width;
    c.beginPath();
    c.arc(9, 4, 2.8, 0, Math.PI * 2);
    c.stroke();
  }
}

export const WEEDS = {
  eelgrass: { width: 60, height: 100 },
  kelp: { width: 56, height: 170 },
  branching: { width: 70, height: 80 },
};
export type Weed = keyof typeof WEEDS;

export const paintWeed: Record<Weed, (c: Ctx) => void> = {
  eelgrass(c) {
    const r = scatter(4);
    for (let i = 0; i < 11; i++) {
      const x = 18 + r() * 24;
      const top = 100 - (42 + r() * 54);
      const lean = (r() - 0.5) * 34;
      fill(c, `M${x - 2.5} 100 C${x - 3} 70 ${x + lean * 0.3} 50 ${x + lean} ${top} C${x + lean * 0.5 + 4} 52 ${x + 3} 74 ${x + 2.500} 100 Z`, gradient(c, top, 100, '#a9d84a', '#3f8f2e', '#1d4f22'), 'rgba(10,50,20,0.6)', 0.6);
      line(c, `M${x} 96 C${x} 70 ${x + lean * 0.4} 52 ${x + lean} ${top + 3}`, 'rgba(230,255,160,0.4)', 0.7);
    }
  },
  kelp(c) {
    const r = scatter(14);
    for (const [base, height] of [[20, 166], [38, 130]]) {
      const stem = (y: number) => base + Math.sin((170 - y) / 26) * 7;
      for (let y = 170; y > 170 - height; y -= 3) line(c, `M${stem(y)} ${y} L${stem(y - 3)} ${y - 3}`, '#5c5a1c', 2.6);
      for (let y = 160, side = 1; y > 176 - height; y -= 10, side = -side) {
        const x = stem(y);
        const reach = 14 + r() * 10;
        fill(c, `M${x} ${y} C${x + side * 6} ${y - 10} ${x + side * reach} ${y - 8} ${x + side * reach} ${y - 24} C${x + side * reach * 0.5} ${y - 14} ${x + side * 3} ${y - 8} ${x} ${y} Z`, gradient(c, y - 24, y, '#c2a832', '#7d8a26', '#3c5418'), 'rgba(40,40,5,0.6)', 0.6);
      }
    }
  },
  branching(c) {
    const r = scatter(33);
    for (const x of [18, 36, 52]) branches(c, x, 80, 17, -1.57 + (r() - 0.5) * 0.5, 3.4, '#4cbf3a', '#b6f56a', r, 3);
  },
};

export const TURTLE = { width: 96, height: 56 };

/** A turtle seen from the side, swimming right. Its flippers are painted mid-stroke. */
export function paintTurtle(c: Ctx) {
  const flipper = (d: string) => fill(c, d, '#5c6a3c', '#2a3420', 1.2);
  flipper('M30 36 C20 40 8 48 4 54 C18 54 32 46 38 40 Z');
  fill(c, 'M66 26 C74 18 92 16 94 26 C96 34 84 36 76 34 L68 36 Z', '#8a9458', '#2a3420', 1.2);
  blob(c, 87, 24, 2, 2, '#10140c');
  fill(c, 'M14 34 C18 10 40 4 56 10 C68 16 72 28 70 34 C54 44 28 44 14 34 Z', gradient(c, 6, 42, '#8a6a32', '#4c4a26', '#2e3420'), '#20260f', 1.4);
  for (const [x, y] of [[32, 20], [46, 16], [58, 24], [42, 30], [28, 32], [56, 35]]) blob(c, x, y, 6.5, 5, 'rgba(206,170,86,0.55)');
  fill(c, 'M14 34 C28 44 54 44 70 34 C60 48 26 48 14 34 Z', '#c8c08a', '#2a3420', 1);
  flipper('M54 38 C58 46 56 54 48 56 C44 50 44 44 46 40 Z');
  flipper('M14 34 C6 32 2 36 1 40 C8 42 14 40 18 37 Z');
}

/** Sea anemone, drawn every frame: a low foot and a dome of round-tipped arms that sway. */
export function paintAnemone(c: Ctx, x: number, y: number, size: number, time: number) {
  const foot = `M${x - size * 0.5} ${y} C${x - size * 0.42} ${y - size * 0.34} ${x + size * 0.42} ${y - size * 0.34} ${x + size * 0.5} ${y} Z`;
  fill(c, foot, gradient(c, y - size * 0.3, y, '#c0567e', '#5e1f48'));
  c.lineCap = 'round';
  // Back row first, so the front arms overlap it.
  for (const [count, length, width, shade, tip, lift] of [
    [13, 0.86, 0.1, '#8d4f9e', '#d9a6e6', 0.2],
    [11, 0.7, 0.11, '#c2649f', '#ffc4e2', 0.16],
    [8, 0.46, 0.11, '#e58bb4', '#ffe0ee', 0.1],
  ] as const) {
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1) - 0.5;
      const angle = -Math.PI / 2 + t * 2.5 + Math.sin(time * 1.3 + i * 1.9 + count) * 0.14;
      const reach = size * length * (0.85 + 0.15 * Math.sin(i * 5.3 + count));
      const rootX = x + t * size * 0.6;
      const rootY = y - size * lift;
      const endX = rootX + Math.cos(angle) * reach;
      const endY = rootY + Math.sin(angle) * reach;
      const bend = Math.sin(time * 1.1 + i * 2.7) * size * 0.1;
      // Tapered by drawing the arm in ever thinner, longer strokes.
      for (const [part, thick] of [[0.45, 1.35], [0.75, 1], [1, 0.62]] as const) {
        c.strokeStyle = shade;
        c.lineWidth = size * width * thick;
        c.beginPath();
        c.moveTo(rootX, rootY);
        c.quadraticCurveTo(
          rootX + ((endX - rootX) * part) / 2 + bend,
          rootY + ((endY - rootY) * part) / 2 - size * 0.08,
          rootX + (endX - rootX) * part + bend * part * part * 0.6,
          rootY + (endY - rootY) * part,
        );
        c.stroke();
      }
      blob(c, endX + bend * 0.6, endY, size * width * 0.55, size * width * 0.55, tip);
    }
  }
}

export const OCTOPUS_ART = { width: 76, height: 68 };

/** An octopus facing right, its arms curling. Painted every frame it is on screen. */
export function paintOctopus(c: Ctx, time = 0) {
  c.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const t = i / 7 - 0.5;
    const back = i % 2 === 1;
    const wave = Math.sin(time * 5 + i * 1.4) * 6;
    const x = 38 + t * 30;
    const endX = 38 + t * 68 + wave * 0.6 - 4;
    const endY = 60 - Math.abs(t) * 12 + Math.cos(time * 4 + i) * 3;
    for (const [part, thick] of [[0.5, 8], [0.78, 5.5], [1, 3]] as const) {
      c.strokeStyle = back ? '#a8361f' : '#de5630';
      c.lineWidth = thick;
      c.beginPath();
      c.moveTo(x, 36);
      c.bezierCurveTo(x + wave * part, 36 + 18 * part, x + (endX - x) * part, 36 + (endY - 30) * part, x + (endX - x) * part, 36 + (endY - 36) * part);
      c.stroke();
    }
    if (!back) for (let k = 1; k <= 3; k++) blob(c, x + ((endX - x) * k * k) / 11, 36 + ((endY - 36) * k) / 3.6, 1.3, 1.3, '#ffc2a8');
  }
  fill(c, 'M18 34 C12 12 26 2 40 2 C58 2 66 18 60 34 C56 44 24 44 18 34 Z', gradient(c, 2, 42, '#ff8a55', '#d24424'), '#7a1f10', 1.4);
  blob(c, 30, 12, 8, 4.5, 'rgba(255,220,200,0.45)', -0.4);
  for (const x of [38, 52]) {
    blob(c, x, 26, 5.6, 6.4, '#ffffff');
    blob(c, x + 1.6, 27, 3, 3.6, '#1a1210');
    blob(c, x + 2.6, 25.5, 1, 1, '#ffffff');
  }
}

export const INK_ART = 250;

/** A cloud of ink: dense in the middle, ragged at the edge. */
export function paintInk(c: Ctx) {
  const r = scatter(77);
  const puff = (x: number, y: number, radius: number, alpha: number) => {
    const g = c.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, `rgba(12,8,28,${alpha})`);
    g.addColorStop(0.65, `rgba(20,12,40,${alpha * 0.85})`);
    g.addColorStop(1, 'rgba(30,18,56,0)');
    blob(c, x, y, radius, radius, g);
  };
  puff(125, 125, 120, 0.96);
  for (let i = 0; i < 60; i++) {
    const a = r() * Math.PI * 2;
    const d = 30 + r() * 68;
    puff(125 + Math.cos(a) * d, 125 + Math.sin(a) * d, 16 + r() * 24, 0.55 + r() * 0.4);
  }
}

export const JELLY_ART = { width: 52, height: 76 };

/** A glowing jellyfish: a pulsing bell, frilled arms and fine trailing threads. */
export function paintJellyfish(c: Ctx, time = 0) {
  const squeeze = Math.sin(time * 3.2) * 0.09;
  const half = 22 * (1 - squeeze);
  const top = 4 - squeeze * 20;
  c.lineCap = 'round';
  blob(c, 26, 22, 25, 22, 'rgba(255,150,230,0.16)');
  for (let i = 0; i < 7; i++) {
    const x = 26 + (i / 6 - 0.5) * half * 1.7;
    const sway = Math.sin(time * 2.4 + i * 1.3) * 6;
    line(c, `M${x} 28 C${x + sway} 42 ${x - sway} 56 ${x + sway * 0.6} ${66 + (i % 3) * 3}`, 'rgba(255,190,240,0.65)', 1);
  }
  for (const i of [-1, 0, 1]) {
    const sway = Math.sin(time * 2 + i * 2) * 4;
    line(c, `M${26 + i * 6} 28 q${sway} 8 0 14 t${sway} 16`, 'rgba(255,120,210,0.8)', 3.2);
  }
  const bell = `M${26 - half} 30 C${26 - half} ${top - 4} ${26 + half} ${top - 4} ${26 + half} 30 Q${26 + half * 0.66} 25 ${26 + half * 0.33} 31 Q26 25 ${26 - half * 0.33} 31 Q${26 - half * 0.66} 25 ${26 - half} 30 Z`;
  fill(c, bell, gradient(c, top, 31, 'rgba(255,215,248,0.95)', 'rgba(232,110,214,0.72)', 'rgba(160,80,220,0.6)'), 'rgba(255,230,252,0.9)', 1.2);
  blob(c, 26 - half * 0.4, top + 10, half * 0.24, 4, 'rgba(255,255,255,0.65)', -0.6);
  for (const i of [-1, 0, 1]) blob(c, 26 + i * 7, 19 + Math.abs(i) * 2, 3, 4.5, 'rgba(255,240,120,0.55)', i * 0.4);
}

export const CURRENT_ART = { width: 60, height: 40 };

/** The sign for moving water, as the level card shows it. */
export function paintCurrent(c: Ctx) {
  c.lineCap = 'round';
  c.lineJoin = 'round';
  for (const [y, from] of [[9, 8], [20, 2], [31, 12]]) {
    line(c, `M${from} ${y} q8 -6 16 0 t16 0 t12 0`, '#7fe0f0', 3);
    line(c, `M${from + 40} ${y - 5} l7 5 l-7 5`, '#7fe0f0', 3);
  }
}
