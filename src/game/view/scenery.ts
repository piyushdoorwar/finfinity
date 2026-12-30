/** The lake itself: sky, shore, water, bed and plants. Pure canvas, painted from reference photos. */
import { WATER_Y, WORLD } from '../rules/config';
import { CUCUMBER, paintCucumber } from './creatures';
import { pool, solid } from './relief';
import { blob, fill, gradient, line, scatter } from './species';
import { BLEED } from './viewport';

type Ctx = CanvasRenderingContext2D;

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
  // Folded rock, lit like everything else.
  solid(c, [LEFT, 14, RIGHT - LEFT, WATER_Y - 14], { bulge: 15, depth: trees ? 0.8 : 0.5, detail: trees ? 2.6 : 1.6 }, (l) => {
    fill(l, d, gradient(l, 20, WATER_Y, ...colours));
    l.save();
    l.clip(new Path2D(d));
    for (let i = 0; i < 260; i++) {
      const [x, y] = points[Math.floor(r() * points.length)];
      const lean = (r() - 0.5) * 44;
      line(l, `M${x} ${y} q${lean * 0.3} ${12 + r() * 14} ${lean} ${30 + r() * 44}`, r() < 0.5 ? 'rgba(255,255,220,0.1)' : 'rgba(5,30,40,0.16)', 2 + r() * 5);
    }
    l.restore();
  });
  if (!trees) return;
  // Pines in three rows, the nearest largest and darkest.
  for (const [row, tall] of [[0, 5], [1, 7.5], [2, 10.5]] as const) {
    solid(c, [LEFT, WATER_Y - 44, RIGHT - LEFT, 44], { bulge: 2.6, detail: 0.6, shadow: 1.6 }, (l) => {
      l.save();
      l.clip(new Path2D(d));
      for (let i = 0; i < trees * 0.9; i++) {
        const x = LEFT + r() * (RIGHT - LEFT);
        const y = WATER_Y - (2 - row) * 11 - r() * 9;
        const h = tall * (0.7 + r() * 0.6);
        const colour = ['#3d7446', '#2c6238', '#1e4c2c'][row];
        for (const [up, wide] of [[0, 0.4], [0.3, 0.31], [0.58, 0.2]]) fill(l, `M${x - h * wide} ${y - h * up} L${x} ${y - h * (up + 0.46)} L${x + h * wide} ${y - h * up} Z`, colour);
      }
      l.restore();
    });
  }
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

/** A branching coral standing at (x, y). */
function coral(c: Ctx, x: number, y: number, size: number, colours: [string, string], seed: number) {
  const r = scatter(seed);
  pool(c, x, y + 1, size * 1.1, size * 0.22);
  solid(c, [x - size * 2.4, y - size * 3.4, size * 4.8, size * 3.6], { bulge: size * 0.13, detail: 0.6, gloss: 0.35 }, (l) => {
    for (const lean of [-0.5, 0.45, 0]) branches(l, x + lean * size * 0.5, y, size * 0.95, -1.57 + lean, size * 0.32, colours[0], colours[1], r, 3);
  });
}

/** A boulder coral, folded like a brain. */
function brain(c: Ctx, x: number, y: number, rx: number, ry: number, dark: string, light: string, seed: number) {
  const r = scatter(seed);
  pool(c, x, y + ry * 0.8, rx * 1.25, ry * 0.4);
  solid(c, [x - rx, y - ry, rx * 2, ry * 2], { bulge: ry * 0.75, detail: 1.6, gloss: 0.3, shadow: 2 }, (l) => {
    l.beginPath();
    l.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    l.fillStyle = light;
    l.fill();
    l.clip();
    for (let i = 0; i < rx * 2.4; i++) {
      const px = x + (r() - 0.5) * rx * 2;
      const py = y + (r() - 0.5) * ry * 2;
      line(l, `M${px} ${py} q${3 + r() * 3} ${(r() - 0.5) * 9} ${6 + r() * 3} ${(r() - 0.5) * 4} t${3 + r() * 4} ${(r() - 0.5) * 7}`, dark, 1.5);
    }
  });
}

/** A cluster of hollow tubes. */
function sponge(c: Ctx, x: number, y: number, size: number, colours: [string, string], seed: number) {
  const r = scatter(seed);
  pool(c, x, y + 1, size * 1.1, size * 0.25);
  for (const [dx, tall, wide] of [[-0.5, 1.5, 0.36], [0.42, 1.75, 0.36], [-0.12, 1.15, 0.42], [0.72, 0.9, 0.34], [-0.8, 0.8, 0.3]]) {
    const w = size * wide;
    const h = size * tall;
    const lean = dx * size * 0.35;
    const X = x + dx * size;
    solid(c, [X - w * 2 + Math.min(0, lean), y - h - w, w * 4 + Math.abs(lean), h + w * 1.6], { bulge: w * 0.6, detail: 0.9, gloss: 0.3, shadow: 2 }, (l) => {
      const tube = `M${X - w * 0.5} ${y + 1} C${X - w * 0.6} ${y - h * 0.4} ${X + lean - w * 0.75} ${y - h * 0.7} ${X + lean - w * 0.62} ${y - h} L${X + lean + w * 0.62} ${y - h} C${X + lean + w * 0.75} ${y - h * 0.7} ${X + w * 0.6} ${y - h * 0.4} ${X + w * 0.5} ${y + 1} Z`;
      fill(l, tube, gradient(l, y - h, y, ...colours));
      blob(l, X + lean, y - h, w * 0.62, w * 0.24, colours[0]);
      for (let i = 0; i < 26; i++) blob(l, X + lean * 0.5 + (r() - 0.5) * w, y - r() * h * 0.9, 0.5 + r() * 0.6, 0.5 + r() * 0.8, 'rgba(70,20,40,0.4)');
    });
    blob(c, X + lean, y - h, w * 0.44, w * 0.16, 'rgba(40,8,30,0.85)');
  }
}

/** A lace fan standing edge-on to the current. */
function fan(c: Ctx, x: number, y: number, size: number, colour: string, seed: number) {
  const r = scatter(seed);
  pool(c, x, y + 1, size * 0.5, size * 0.12);
  solid(c, [x - size, y - size * 1.5, size * 2, size * 1.55], { bulge: 1.2, detail: 0.6 }, (l) => {
    for (let i = 0; i < 17; i++) {
      const a = -Math.PI / 2 + (i / 16 - 0.5) * 2.1;
      const reach = size * (1.1 + 0.22 * Math.cos((i / 16 - 0.5) * 3) + r() * 0.12);
      line(l, `M${x} ${y} Q${x + Math.cos(a) * reach * 0.3} ${y - reach * 0.5} ${x + Math.cos(a) * reach * 0.8} ${y + Math.sin(a) * reach}`, colour, 1.9);
    }
    for (let k = 0.3; k < 1.05; k += 0.11) line(l, `M${x - size * 0.72 * k} ${y - size * 0.72 * k} Q${x} ${y - size * 1.62 * k} ${x + size * 0.72 * k} ${y - size * 0.72 * k}`, colour, 0.9);
  });
}

/** A weathered boulder, flat at the foot. */
export function rock(c: Ctx, x: number, y: number, size: number, seed: number) {
  const r = scatter(seed);
  // An uneven dome of flat facets.
  const points = Array.from({ length: 13 }, (_, i) => {
    const a = Math.PI + (i / 12) * Math.PI;
    const k = 0.86 + r() * 0.24;
    return [x + Math.cos(a) * size * (i % 12 ? k : 1), y + Math.sin(a) * size * 0.76 * k] as const;
  });
  const d = `M${points.map((p) => p.join(' ')).join(' L')} Q${x} ${y + size * 0.16} ${x - size} ${y} Z`;
  pool(c, x + size * 0.06, y + size * 0.04, size * 1.25, size * 0.2, 0.6);
  solid(c, [x - size * 1.1, y - size * 0.9, size * 2.2, size * 1.05], { bulge: Math.min(18, size * 0.3), detail: 2.2, gloss: 0.12 }, (l) => {
    fill(l, d, gradient(l, y - size * 0.8, y, '#a09b88', '#767a78', '#4c5a64'));
    l.save();
    l.clip(new Path2D(d));
    // Facets and cracks.
    for (let i = 0; i < 14; i++) {
      const [px, py] = [x + (r() - 0.5) * size * 1.8, y - r() * size * 0.8];
      const s = size * (0.2 + r() * 0.3);
      fill(l, `M${px} ${py} l${s} ${-s * r() * 0.5} l${-s * 0.2} ${s * 0.7} l${-s * 0.9} ${s * 0.2} Z`, r() < 0.5 ? 'rgba(210,204,180,0.18)' : 'rgba(24,34,44,0.2)');
      line(l, `M${px} ${py} l${s * 0.4} ${s * 0.3} l${s * 0.1} ${s * 0.4}`, 'rgba(18,26,34,0.4)', 1);
    }
    for (let i = 0; i < size * 5; i++) blob(l, x + (r() - 0.5) * size * 2, y - r() * size * 0.9, 0.5 + r() * 1.3, 0.4 + r(), ['rgba(222,214,180,0.4)', 'rgba(20,30,34,0.45)', 'rgba(170,96,140,0.4)'][Math.floor(r() * 3)]);
    // Weed furs the top.
    for (let i = 0; i < size * 3.4; i++) {
      const px = x + (r() - 0.5) * size * 1.7;
      const cap = Math.sqrt(Math.max(0, 1 - ((px - x) / size) ** 2)) * size * 0.76;
      blob(l, px, y - cap * (0.72 + r() * 0.34), 1 + r() * 2.2, 0.8 + r() * 1.2, r() < 0.5 ? 'rgba(96,146,74,0.75)' : 'rgba(58,108,66,0.75)');
    }
    l.restore();
  });
}

/** Five tapering arms. `pale` draws the pink-spotted star, otherwise the knobbed red one. */
export function starfish(c: Ctx, x: number, y: number, size: number, turn: number, pale: boolean) {
  pool(c, x, y + 2, size * 1.15, size * 0.7, 0.45);
  c.save();
  c.translate(x, y);
  c.scale(1, 0.66);
  let d = '';
  const at = (angle: number, radius: number) => `${Math.cos(angle + turn) * radius} ${Math.sin(angle + turn) * radius}`;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    d += `${i ? 'L' : 'M'}${at(a - 0.63, size * 0.36)} Q${at(a - 0.16, size * 0.6)} ${at(a - 0.09, size)} Q${at(a, size * 1.1)} ${at(a + 0.09, size)} Q${at(a + 0.16, size * 0.6)} ${at(a + 0.63, size * 0.36)} `;
  }
  solid(c, [-size * 1.2, -size * 1.2, size * 2.4, size * 2.4], { bulge: size * 0.2, detail: 1.4, gloss: 0.4 }, (l) => {
    fill(l, `${d}Z`, pale ? '#f58a34' : '#c4401f');
    const r = scatter(pale ? 9 : 13);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + turn;
      for (let k = 1; k <= 7; k++) {
        const radius = (k / 7.6) * size;
        for (const side of [-1, 0, 1]) {
          const off = side * (1 - k / 8) * size * 0.17 + (r() - 0.5);
          const dot = size * 0.055 * (1.2 - k / 12);
          blob(l, Math.cos(a) * radius - Math.sin(a) * off, Math.sin(a) * radius + Math.cos(a) * off, dot, dot, pale ? '#ffe2f4' : side ? '#f4dccb' : '#ffc23c');
        }
      }
    }
  });
  c.restore();
}

/** Open water, brightest under the surface at the middle. */
export function paintWater(c: Ctx, width: number, height: number) {
  const [left, right] = [-BLEED.x, width + BLEED.x];
  const floor = height - WATER_Y;
  c.fillStyle = gradient(c, 0, floor, '#35c0cc', '#1786a6', '#0b5680', '#07365a');
  c.fillRect(left, 0, right - left, floor + BLEED.bottom);
  const sun = c.createRadialGradient(width / 2, -60, 20, width / 2, -60, floor * 1.05);
  sun.addColorStop(0, 'rgba(190,255,240,0.42)');
  sun.addColorStop(0.5, 'rgba(120,230,235,0.12)');
  sun.addColorStop(1, 'rgba(120,230,235,0)');
  c.fillStyle = sun;
  c.fillRect(left, 0, right - left, floor);
}

/** How far up the reef in the distance reaches. */
export const FAR = 210;

/** Two ranges of reef, lost in the blue. The foot of this strip is the lake's floor line. */
export function paintFar(c: Ctx, width: number) {
  const [left, right] = [-BLEED.x, width + BLEED.x];
  const r = scatter(17);
  for (const [base, spread, colours] of [[FAR - 96, 86, ['#125f86', '#0d4d74']], [FAR - 70, 62, ['#0f5078', '#0b3e62']]] as const) {
    solid(c, [left, 0, right - left, FAR], { bulge: 7, depth: 0.35, detail: 1.4 }, (l) => {
      l.fillStyle = gradient(l, base - spread, FAR, ...colours);
      // Broken crags, higher towards the sides, with a few towers.
      let d = `M${left} ${FAR}`;
      let crag = 0;
      for (let x = left; x <= right; x += 6 + r() * 9) {
        const slope = Math.min(1.25, Math.abs(x - width / 2) / (width / 2));
        crag = crag * 0.72 + (r() - 0.5) * 26 * (0.3 + slope);
        d += ` L${x} ${base + 22 - slope * spread * 0.62 - crag}`;
        if (r() < 0.1 * slope) {
          const [tall, wide] = [16 + r() * 26, 5 + r() * 7];
          const y = base + 22 - slope * spread * 0.62 - crag;
          d += ` l${wide * 0.3} ${-tall} l${wide * 0.7} ${-3 - r() * 4} l${wide * 0.5} ${tall * 0.6} L${x + wide * 2} ${y}`;
          x += wide * 2;
        }
      }
      const shape = new Path2D(`${d} L${right} ${FAR} Z`);
      l.fill(shape);
      l.clip(shape);
      for (let i = 0; i < 420; i++) line(l, `M${left + r() * (right - left)} ${base - spread + r() * (spread + 60)} l${(r() - 0.5) * 12} ${8 + r() * 22}`, r() < 0.5 ? 'rgba(120,200,220,0.07)' : 'rgba(0,20,50,0.12)', 2 + r() * 5);
    });
  }
}

/** How far the bed's painting reaches above the floor line. */
export const BED_ABOVE = 170;

/** Z7: the bed, a sandy floor that runs back into the haze. y = 0 is the floor line. */
export function paintBed(c: Ctx, width: number) {
  const LEFT = -BLEED.x;
  const RIGHT = width + BLEED.x;
  const wide = RIGHT - LEFT;
  /** Places something drawn for the wide lake at the same spot across this one. */
  const at = (x: number) => (x * width) / WORLD.width;
  const bottom = BLEED.bottom;
  const r = scatter(17);
  const sand = `M${LEFT} ${bottom} L${LEFT} -62 C-380 -52 -180 -74 0 -62 C${at(120)} -72 ${at(220)} -54 ${at(360)} -59 C${at(500)} -64 ${at(620)} -52 ${width} -66 C${width + 180} -54 ${width + 380} -74 ${RIGHT} -58 L${RIGHT} ${bottom} Z`;
  fill(c, sand, gradient(c, -70, 90, '#2a6f8c', '#6fa3a6', '#c4cdb4', '#8c9a90', '#3f5661'));
  c.save();
  c.clip(new Path2D(sand));
  // Ripples: close and faint far off, broad and bold near by. Each has a lit crest and a shaded trough.
  for (let y = -60, gap = 3; y < 110; y += gap, gap *= 1.17) {
    const near = (y + 66) / 176;
    for (let x = LEFT - r() * 90; x < RIGHT; ) {
      const run = (26 + r() * 60) * (0.5 + near * 1.6);
      const lift = 1.5 + near * 5;
      const ripple = (dy: number) => `M${x} ${y + dy} q${run * 0.25} ${-lift} ${run * 0.5} 0 t${run * 0.5} ${(r() - 0.5) * 2}`;
      line(c, ripple(1 + near * 2), `rgba(38,72,84,${0.12 + near * 0.16})`, 0.8 + near * 3);
      line(c, ripple(0), `rgba(255,252,226,${0.14 + near * 0.26})`, 0.7 + near * 2);
      x += run * (0.8 + r() * 0.8);
    }
  }
  for (let i = 0; i < 1900; i++) {
    const k = r() ** 1.6;
    const size = 0.3 + k * 1.3;
    blob(c, LEFT + r() * wide, -58 + k * 190, size, size * 0.7, r() < 0.5 ? 'rgba(255,248,225,0.55)' : 'rgba(40,56,62,0.45)');
  }
  c.restore();
  // Pebbles.
  solid(c, [LEFT, -56, wide, 80], { bulge: 1.8, detail: 0.5, gloss: 0.3 }, (l) => {
    for (let i = 0; i < wide / 15; i++) {
      const k = r();
      const s = 1.2 + k * 3.4;
      blob(l, LEFT + r() * wide, -46 + k * 58, s, s * 0.62, ['#a8a48e', '#7f8c8c', '#c2ad8c', '#6a7a80', '#b98f7c'][Math.floor(r() * 5)], (r() - 0.5) * 0.6);
    }
  });

  // Rock and coral walls just outside the play area, and more beyond them.
  for (const side of [-1, 1]) {
    const edge = side < 0 ? 0 : width;
    for (const [out, up, size, seed] of [[430, -14, 96, 37], [300, -22, 62, 35], [150, -8, 90, 33], [44, -14, 66, 31]] as const) {
      const x = edge + side * out;
      rock(c, x, up, size, seed + side);
      coral(c, x - side * 20, up - size * 0.56, 20, out % 4 ? ['#c24c8a', '#ffb3d6'] : ['#d06a2c', '#ffd0a0'], seed + 3);
      brain(c, x + side * 46, up - 4, 28, 18, '#6e3a5a', '#c87aa0', seed + 5);
      fan(c, x + side * 12, up - size * 0.66, 30, '#9a5cc4', seed + 7);
    }
  }

  // The reef, furthest pieces first.
  rock(c, at(318), -46, 17, 23);
  rock(c, at(560), -48, 14, 25);
  rock(c, at(238), -26, 27, 19);
  rock(c, at(640), -28, 32, 12);
  sponge(c, at(416), -40, 11, ['#e8b84a', '#a8642c'], 5);
  coral(c, at(236), -44, 9.5, ['#c8b25a', '#fff0ac'], 41);
  brain(c, at(655), -44, 17, 11, '#6e5a2a', '#cdb468', 42);
  rock(c, at(40), -14, 62, 5);
  rock(c, at(760), -16, 68, 8);
  fan(c, at(22), -54, 32, '#a05ccc', 43);
  coral(c, at(48), -58, 17, ['#c99a3c', '#f4dd8a'], 44);
  coral(c, at(772), -64, 18, ['#d06a2c', '#ffc27a'], 45);
  sponge(c, at(732), -50, 15, ['#e87aa8', '#8c3a78'], 46);
  brain(c, at(80), -26, 25, 17, '#8a4a2c', '#dc9860', 47);
  brain(c, at(728), -22, 28, 18, '#8e2c58', '#ec7fa8', 48);
  coral(c, at(112), -8, 13, ['#c24c8a', '#ffb3dc'], 49);
  coral(c, at(694), -8, 13, ['#8c5cc8', '#d9bcff'], 50);
  brain(c, at(136), -8, 15, 9, '#35685c', '#7cc4aa', 51);
  starfish(c, at(528), -13, 17, -0.3, false);
  starfish(c, at(196), -6, 14, 0.5, true);
  starfish(c, at(752), -50, 11, 0.9, true);
  for (const [x, y, k, flip] of [[at(400), -18, 0.62, 1], [at(612), -2, 0.72, -1]]) {
    pool(c, x, y + 1, CUCUMBER.width * k * 0.52, 5, 0.6);
    c.save();
    c.translate(x, y);
    c.scale(k * flip, k);
    c.translate(-CUCUMBER.width / 2, -34);
    paintCucumber(c);
    c.restore();
  }
  // Empty shells.
  for (const [x, y, s, turn] of [[at(286), -8, 6, -0.4], [at(462), -4, 5, 0.5], [at(580), -34, 3.6, 0.2]]) {
    pool(c, x, y + s * 0.5, s * 1.4, s * 0.5);
    solid(c, [x - s * 1.5, y - s * 1.5, s * 3, s * 3], { bulge: s * 0.4, detail: 1.4, gloss: 0.5 }, (l) => {
      l.translate(x, y);
      l.rotate(turn);
      fill(l, `M0 ${s * 0.7} C${-s * 1.5} ${s * 0.1} ${-s} ${-s} 0 ${-s} C${s} ${-s} ${s * 1.5} ${s * 0.1} 0 ${s * 0.7} Z`, '#f2cdb4');
      for (let i = -3; i <= 3; i++) line(l, `M0 ${s * 0.7} L${i * s * 0.3} ${-s}`, 'rgba(170,90,70,0.5)', s * 0.09);
    });
  }
}

/** The whole lake in one, for the opening. */
export function paintDeep(c: Ctx, width: number = WORLD.width, height: number = WORLD.height) {
  const floor = height - WATER_Y;
  paintWater(c, width, height);
  c.save();
  c.translate(0, floor - FAR);
  paintFar(c, width);
  c.translate(0, FAR);
  paintBed(c, width);
  c.restore();
}

export const CLOUD = { width: 130, height: 60 };

/** A heaped cloud, white above and blue beneath. */
export function paintCloud(c: Ctx) {
  const r = scatter(5);
  solid(c, [0, 0, CLOUD.width, CLOUD.height], { bulge: 11, depth: 0.5 }, (l) => {
    for (const [x, y, s] of [[26, 40, 13], [46, 30, 18], [70, 26, 21], [92, 35, 16], [108, 43, 10], [60, 42, 16], [82, 44, 13]]) {
      blob(l, x, y, s, s * 0.86, '#eef6fc');
      for (let i = 0; i < 5; i++) blob(l, x + (r() - 0.5) * s * 1.6, y - r() * s * 0.7, s * 0.4, s * 0.36, '#eef6fc');
    }
    l.clearRect(0, 52, CLOUD.width, 10);
  });
}

export const BUBBLE = 24;

/** A bubble: clear in the middle, bright at the rim, with the sky reflected in it. */
export function paintBubble(c: Ctx) {
  const m = BUBBLE / 2;
  const g = c.createRadialGradient(m, m, 2, m, m, 11);
  g.addColorStop(0, 'rgba(210,250,255,0.04)');
  g.addColorStop(0.72, 'rgba(210,250,255,0.14)');
  g.addColorStop(0.92, 'rgba(230,255,255,0.75)');
  g.addColorStop(1, 'rgba(230,255,255,0)');
  blob(c, m, m, 11, 11, g);
  blob(c, m - 3.6, m - 4.4, 3, 1.9, 'rgba(255,255,255,0.95)', -0.7);
  blob(c, m + 3.4, m + 5, 2.8, 1.1, 'rgba(255,255,255,0.5)', -0.6);
}

export const WEEDS = {
  eelgrass: { width: 60, height: 100 },
  kelp: { width: 76, height: 170 },
  branching: { width: 70, height: 80 },
};
export type Weed = keyof typeof WEEDS;

export const paintWeed: Record<Weed, (c: Ctx) => void> = {
  eelgrass(c) {
    const r = scatter(4);
    // Back blades are darker; each later row stands in front.
    for (const [row, colours] of [['#4c8a34', '#1c4a24'], ['#7cb840', '#2a6a2c'], ['#b4e058', '#3f8f2e']].entries()) {
      solid(c, [0, 0, 60, 100], { bulge: 1.8, detail: 0.6, gloss: 0.35, shadow: 1.6 }, (l) => {
        for (let i = 0; i < 6; i++) {
          const x = 16 + r() * 28;
          const top = 100 - (40 + r() * 40 + (2 - row) * 8);
          const lean = (r() - 0.5) * 34;
          const mid = (100 + top) / 2;
          fill(l, `M${x - 2.8} 100 C${x - 3.4} ${mid + 14} ${x + lean * 0.3} ${mid - 6} ${x + lean} ${top} C${x + lean * 0.5 + 4.5} ${mid - 4} ${x + 3.6} ${mid + 18} ${x + 2.8} 100 Z`, gradient(l, top, 100, ...colours));
          line(l, `M${x} 98 C${x} ${mid + 12} ${x + lean * 0.42} ${mid - 2} ${x + lean} ${top + 3}`, 'rgba(240,255,180,0.45)', 0.7);
        }
      });
    }
  },
  kelp(c) {
    const r = scatter(14);
    for (const [base, height, colours, stalk] of [
      [47, 134, ['#8f8a30', '#5c6c22', '#33481a'], '#5a5a1e'],
      [29, 166, ['#dcc04a', '#97a032', '#4c6420'], '#8a842e'],
    ] as const) {
      const stem = (y: number) => base + Math.sin((170 - y) / 26) * 7;
      const box = [0, 0, 76, 170] as const;
      const leaves = Array.from({ length: Math.floor((height - 16) / 9) }, (_, i) => ({ y: 162 - i * 9, side: i % 2 ? -1 : 1, reach: 13 + r() * 6 }));
      const leaf = (l: Ctx, { y, side, reach }: (typeof leaves)[number]) => {
        const x = stem(y);
        fill(l, `M${x} ${y} C${x + side * 1} ${y - 13} ${x + side * reach * 0.7} ${y - 13} ${x + side * reach} ${y - 27} C${x + side * reach * 1.15} ${y - 12} ${x + side * reach * 0.6} ${y + 1} ${x} ${y} Z`, gradient(l, y - 25, y, ...colours));
        line(l, `M${x} ${y} Q${x + side * reach * 0.6} ${y - 9} ${x + side * reach * 0.95} ${y - 22}`, 'rgba(255,246,170,0.5)', 0.8);
      };
      // Leaves on the far side, the stalk, then those on the near side.
      solid(c, box, { bulge: 2.6, detail: 0.9, gloss: 0.4, shadow: 1.5 }, (l) => leaves.filter((p) => p.side < 0).forEach((p) => leaf(l, p)));
      solid(c, box, { bulge: 1.4, detail: 0.4, gloss: 0.4, shadow: 1.5 }, (l) => {
        for (let y = 170; y > 170 - height; y -= 3) line(l, `M${stem(y)} ${y} L${stem(y - 3)} ${y - 3}`, stalk, 2.8);
      });
      solid(c, box, { bulge: 2.6, detail: 0.9, gloss: 0.4, shadow: 1.5 }, (l) => {
        leaves.filter((p) => p.side > 0).forEach((p) => leaf(l, p));
        // Air bladders hold it up.
        for (const { y, side } of leaves) blob(l, stem(y) + side * 2.4, y - 1, 1.9, 2.2, '#c9b23e');
      });
    }
  },
  branching(c) {
    const r = scatter(33);
    for (const [x, colour, tip] of [[20, '#2f8a34', '#86d85a'], [50, '#2f8a34', '#86d85a'], [35, '#56c040', '#c4f57a']] as const) {
      solid(c, [0, 0, 70, 80], { bulge: 1.8, detail: 0.5, gloss: 0.4, shadow: 1.6 }, (l) => branches(l, x, 80, 13, -1.57 + (r() - 0.5) * 0.3, 4.4, colour, tip, r, 4));
    }
  },
};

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

export const FRONT_ART = { width: 130, height: 250 };

/** Weeds close to the eye: large, dark and soft, so the lake seems to lie behind them. */
export function paintFront(c: Ctx) {
  const r = scatter(88);
  c.filter = 'blur(2px)';
  for (let i = 0; i < 9; i++) {
    const x = 20 + r() * 80;
    const top = 250 - (90 + r() * 155);
    const lean = (r() - 0.5) * 60;
    fill(c, `M${x - 8} 252 C${x - 14} 180 ${x + lean} 130 ${x + lean} ${top} C${x + lean + 12} 140 ${x + 10} 190 ${x + 9} 252 Z`, gradient(c, top, 250, 'rgba(10,66,62,0.9)', 'rgba(2,24,32,0.97)'));
  }
  c.filter = 'none';
}
