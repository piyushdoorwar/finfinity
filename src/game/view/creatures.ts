/** The lake's other animals. `phase` runs from 0 to 1 through one loop of a movement and joins up at the ends. */
import { solid, type Box } from './relief';
import { blob, fill, gradient, line, scatter, speckle } from './species';

type Ctx = CanvasRenderingContext2D;
type P = [number, number];
const TURN = Math.PI * 2;

const through = (points: P[]) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ');

/**
 * The line down the middle of an arm: it sets off at `angle`, sweeps by `sweep` along its
 * length and winds into a curl of `curl` towards the tip.
 */
function spine(root: P, angle: number, length: number, sweep: number, curl: number): P[] {
  const points: P[] = [root];
  let [x, y] = root;
  for (let i = 1; i <= 36; i++) {
    const s = i / 36;
    const heading = angle + sweep * s + curl * s ** 3.2;
    x += (Math.cos(heading) * length) / 36;
    y += (Math.sin(heading) * length) / 36;
    points.push([x, y]);
  }
  return points;
}

/** A line along one side of an arm, `way` being 1 or -1, closing in towards the tip. */
const flank = (path: P[], thick: number, way: number, inset = 1) =>
  path.map(([x, y], i): P => {
    const [nx, ny] = path[Math.min(path.length - 1, i + 1)];
    const [px, py] = path[Math.max(0, i - 1)];
    const length = Math.hypot(nx - px, ny - py) || 1;
    const half = (thick * (1 - (i / (path.length - 1)) ** 0.8 * 0.88) * inset) / 2;
    return [x - ((ny - py) / length) * half * way, y + ((nx - px) / length) * half * way];
  });

const ribbon = (path: P[], thick: number) => `${through([...flank(path, thick, 1), ...flank(path, thick, -1).reverse()])} Z`;

/** The box around some points, so that no more is lit than needs to be. */
function around(points: P[], pad: number): Box {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const [x, y] = [Math.min(...xs) - pad, Math.min(...ys) - pad];
  return [x, y, Math.max(...xs) + pad - x, Math.max(...ys) + pad - y];
}

export const OCTOPUS_ART = { width: 124, height: 112 };

function tentacle(c: Ctx, path: P[], thick: number, near: boolean, side: number, seed: number) {
  solid(c, around(path, thick * 0.7), { bulge: thick * 0.5, detail: 0.7, gloss: near ? 0.5 : 0.15, shadow: near ? 1.6 : 0 }, (l) => {
    const shape = ribbon(path, thick);
    fill(l, shape, near ? '#d6462a' : '#8a2a22');
    l.save();
    l.clip(new Path2D(shape));
    const r = scatter(seed);
    for (let i = 0; i < 70; i++) {
      const [x, y] = path[Math.floor(r() * path.length)];
      const size = 0.4 + r() * 1.5;
      blob(l, x + (r() - 0.5) * thick, y + (r() - 0.5) * thick, size, size * 0.7, r() < 0.55 ? 'rgba(140,24,16,0.5)' : 'rgba(255,160,110,0.45)');
    }
    // The pale underside, where the suckers sit.
    line(l, through(flank(path, thick, side, 0.72)), near ? '#f7b08c' : '#b4604e', thick * 0.24);
    l.restore();
    const under = flank(path, thick, side, 0.66);
    for (let i = 5; i < 35; i += i < 20 ? 2 : 1.5) {
      const [x, y] = under[Math.floor(i)];
      const size = thick * 0.15 * (1 - (i / 36) * 0.72);
      blob(l, x, y, size, size, near ? '#ffdcc4' : '#c07c6a');
      blob(l, x, y, size * 0.5, size * 0.5, near ? '#c0604a' : '#6e2a22');
    }
  });
}

/** Z3: an octopus on the move, facing right. */
export function paintOctopus(c: Ctx, phase = 0) {
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const wave = (i: number, by = 0.13) => Math.sin(TURN * phase + i * 1.7) * by;
  // [root, angle, length, sweep, curl, thickness, which side the suckers are on]
  type Arm = [P, number, number, number, number, number, number];
  const far: Arm[] = [
    [[50, 60], 2.72, 50, 0.25 + wave(1), 3.6, 9, 1],
    [[66, 63], 1.85, 47, -0.3 + wave(2), 3.2, 9, 1],
    [[82, 57], 0.3, 45, 0.15 + wave(3), -4.2, 8.5, -1],
  ];
  const near: Arm[] = [
    [[50, 58], 2.95, 52, -0.75 + wave(4), -3.4, 11.5, -1],
    [[80, 60], 0.55, 50, 0.45 + wave(5), -4.4, 11, -1],
    [[57, 62], 2.3, 53, -0.45 + wave(6), 3.5, 12, 1],
    [[74, 63], 1.0, 50, 0.25 + wave(7), -3.6, 12, -1],
    [[65, 64], 1.62, 48, 0.2 + wave(8), -3.3, 12.5, -1],
  ];
  const trace = ([root, angle, length, sweep, curl]: Arm) => spine(root, angle, length, sweep, curl);
  far.forEach((arm, i) => tentacle(c, trace(arm), arm[5], false, arm[6], 3 + i));

  // The web slung between the arms, golden where light comes through.
  const paths = near.map(trace);
  const order = [0, 2, 4, 3, 1].map((i) => paths[i]);
  const web = order.reduce((d, path, i) => {
    const [x, y] = path[14];
    if (!i) return `M54 50 L${x} ${y}`;
    const [px, py] = order[i - 1][14];
    return `${d} Q${((x + px) / 2) * 0.6 + 66 * 0.4} ${((y + py) / 2) * 0.6 + 58 * 0.4} ${x} ${y}`;
  }, '') + ' L78 50 Z';
  solid(c, around([[54, 50], [78, 50], ...order.map((path) => path[14])], 4), { bulge: 5, depth: 0.7, gloss: 0.3, shadow: 1.5 }, (l) => {
    const glow = l.createRadialGradient(66, 62, 4, 66, 64, 28);
    glow.addColorStop(0, '#c8381c');
    glow.addColorStop(0.55, '#f08a34');
    glow.addColorStop(1, '#ffc861');
    fill(l, web, glow);
  });
  paths.forEach((path, i) => tentacle(c, path, near[i][5], true, near[i][6], 11 + i));

  // Mantle and head are one body; its hem melts into the arms.
  const b = Math.sin(TURN * phase) * 1.1;
  const body = `M87 47 C90 37 86 27 77 25 C72 23 68 22 64 19 C58 ${7 - b} 42 ${1 - b} 27 ${5 - b} C${10 - b} ${10 - b} ${3 - b} 30 ${13 - b} 43 C21 53 36 54 45 55 C48 62 50 68 56 71 L80 71 C85 65 86 55 87 47 Z`;
  solid(c, [3, 1, 88, 74], { bulge: 15, detail: 0.9, gloss: 0.75, shine: 34, shadow: 2 }, (l) => {
    fill(l, body, gradient(l, 2, 70, '#f0643a', '#d8432a', '#c23a24'));
    l.save();
    l.clip(new Path2D(body));
    const r = scatter(5);
    // Mottling in patches, then small bumps.
    for (let i = 0; i < 26; i++) blob(l, 6 + r() * 82, 4 + r() * 62, 2 + r() * 5, 1.5 + r() * 3.5, r() < 0.5 ? 'rgba(158,26,18,0.28)' : 'rgba(255,150,92,0.3)', r() * 3);
    for (let i = 0; i < 230; i++) {
      const size = 0.35 + r() * 0.75;
      blob(l, 4 + r() * 84, 2 + r() * 64, size, size, r() < 0.6 ? 'rgba(255,190,140,0.55)' : 'rgba(130,16,12,0.45)');
    }
    // Folds where the mantle meets the head.
    line(l, 'M61 20 C52 28 46 40 46 54', 'rgba(120,14,12,0.5)', 2.2);
    line(l, 'M56 14 C46 24 40 38 40 52', 'rgba(140,20,14,0.28)', 1.6);
    line(l, 'M22 14 C14 22 13 34 20 42', 'rgba(140,20,14,0.22)', 1.6);
    l.restore();
    l.globalCompositeOperation = 'destination-out';
    l.fillStyle = gradient(l, 58, 71, 'rgba(0,0,0,0)', '#000');
    l.fillRect(46, 58, 50, 20);
  });

  // The eye sits on a mound of its own, under a heavy lid.
  solid(c, [58, 20, 34, 34], { bulge: 6, detail: 0.5, gloss: 0.5, shadow: 1.2 }, (l) => {
    blob(l, 74, 37, 10, 9.4, '#dc4c2c');
    blob(l, 74, 38.4, 7.2, 6.4, '#8e2015');
  });
  solid(c, [62, 26, 26, 24], { bulge: 5, gloss: 1.1, shine: 60 }, (l) => {
    const iris = l.createRadialGradient(74, 40, 0.5, 74, 38.6, 6);
    iris.addColorStop(0, '#fff0a0');
    iris.addColorStop(0.6, '#eebb3a');
    iris.addColorStop(1, '#7a4410');
    blob(l, 74, 38.6, 6, 5.4, iris);
    fill(l, 'M69.6 38.6 C71 36.8 77 36.8 78.600 38.6 C77 40.6 71 40.6 69.6 38.6 Z', '#0c0808');
  });
  solid(c, [60, 24, 30, 22], { bulge: 3, gloss: 0.5, shadow: 1 }, (l) => {
    fill(l, 'M64 37 C65 28 82 26 84.5 36 C80 32.8 70 33 64 37 Z', '#e2532f');
  });
  blob(c, 72, 36.8, 1.3, 1, 'rgba(255,255,255,0.95)');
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

export const JELLY_ART = { width: 60, height: 84 };

/** A glowing jellyfish: a pulsing glass bell with its mouth showing, frilled arms and fine threads. */
export function paintJellyfish(c: Ctx, phase = 0) {
  const beat = Math.sin(TURN * phase);
  const half = 23 * (1 - beat * 0.09);
  const top = 5 - beat * 1.8;
  const rim = 31;
  const X = 30;
  c.lineCap = 'round';
  const halo = c.createRadialGradient(X, 24, 6, X, 24, 30);
  halo.addColorStop(0, 'rgba(255,150,235,0.4)');
  halo.addColorStop(1, 'rgba(255,150,235,0)');
  blob(c, X, 24, 30, 24, halo);
  const thread = (i: number, colour: string, width: number) => {
    const x = X + (i / 8 - 0.5) * half * 1.75;
    const sway = Math.sin(TURN * phase - 0.9 + i * 0.7) * 5;
    line(c, `M${x} ${rim} C${x + sway} 44 ${x - sway} 60 ${x + sway * 0.7} ${70 + (i % 3) * 4}`, colour, width);
  };
  for (let i = 0; i < 9; i += 2) thread(i, 'rgba(200,130,235,0.5)', 0.8);
  // The inside of the bell, seen past its near edge.
  blob(c, X, rim - 1, half * 0.95, 5.5, '#7a2f9e');
  blob(c, X, rim, half * 0.72, 3.6, '#4c1670');
  for (const i of [-1.4, 0.2, 1.3, -0.5]) {
    const at = (k: number): P => [X + i * 6 + Math.sin(TURN * phase - k * 5 + i * 2) * (1 + k * 4), rim + k * 33];
    const path = Array.from({ length: 24 }, (_, k) => at(k / 23));
    solid(c, around(path, 5), { bulge: 2.4, gloss: 0.5, shadow: 1, opacity: 0.92 }, (l) => {
      fill(l, ribbon(path, 7), gradient(l, rim, 66, '#ff9be0', '#f26ccb', '#c24fd0'));
      for (let k = 1; k < 22; k += 1.4) {
        const [x, y] = path[Math.floor(k)];
        blob(l, x + (Math.floor(k) % 2 ? 2 : -2) * (1 - k / 26), y, 1.5, 1.1, '#ffd0f2');
      }
    });
  }
  for (let i = 1; i < 9; i += 2) thread(i, 'rgba(255,205,245,0.8)', 1);
  const scallops = Array.from({ length: 6 }, (_, i) => {
    const from = X + half - (i * half) / 3;
    const to = from - half / 3;
    const dip = (x: number) => rim + 4.5 * Math.sqrt(Math.max(0, 1 - ((x - X) / half) ** 2));
    return `Q${(from + to) / 2} ${dip((from + to) / 2) + 3.4} ${to} ${dip(to)}`;
  }).join(' ');
  const bell = `M${X - half} ${rim} C${X - half} ${top - 5} ${X + half} ${top - 5} ${X + half} ${rim} ${scallops} Z`;
  solid(c, [2, 0, 56, 42], { bulge: 12, detail: 0.4, gloss: 0.6, shine: 60, opacity: 0.86 }, (l) => {
    fill(l, bell, gradient(l, top, rim + 6, '#ffc4f0', '#ec7fdc', '#a653d6', '#8038c0'));
    l.save();
    l.clip(new Path2D(bell));
    for (let i = -4; i <= 4; i++) line(l, `M${X} ${top} Q${X + i * half * 0.32} ${top + 5} ${X + i * half * 0.27} ${rim + 6}`, i % 2 ? 'rgba(255,225,255,0.4)' : 'rgba(120,30,170,0.35)', 1);
    // Four glowing rings lie under the dome.
    for (const [x, y, rx] of [[-9.5, 20, 4], [9.5, 20, 4], [-3.2, 24, 4.4], [3.6, 16.5, 3.6]]) {
      l.strokeStyle = 'rgba(255,226,170,0.6)';
      l.lineWidth = 1.3;
      l.beginPath();
      l.ellipse(X + x, y, rx, 2.6, 0, 0, TURN);
      l.stroke();
    }
    speckle(l, 6, 60, X - half, X + half, top, rim, 0.6, 'rgba(255,240,255,0.65)');
    l.restore();
  });
}

/** `mouth` is where a hook holds it. */
export const TURTLE = { width: 104, height: 62, mouth: { x: 98, y: 31 } };

/** A turtle seen from the side and a little above, swimming right. */
export function paintTurtle(c: Ctx, phase = 0) {
  const box = [0, 0, TURTLE.width, TURTLE.height] as const;
  const limb = (d: string, near: boolean, x: number, y: number, turn: number) => {
    c.save();
    c.translate(x, y);
    c.rotate(turn);
    c.translate(-x, -y);
    solid(c, box, { bulge: 4, detail: 1, gloss: near ? 0.35 : 0, shadow: near ? 2.4 : 0 }, (l) => {
      fill(l, d, near ? '#7d8e50' : '#48562f');
      l.save();
      l.clip(new Path2D(d));
      // Scales, dark with pale seams.
      const r = scatter(61);
      for (let i = 0; i < 120; i++) blob(l, r() * 104, 26 + r() * 36, 1.3 + r() * 1.5, 1 + r(), near ? 'rgba(48,62,28,0.75)' : 'rgba(28,38,18,0.7)');
      l.restore();
    });
    c.restore();
  };
  const stroke = Math.sin(TURN * phase);
  limb('M60 42 C66 48 66 58 58 61 C52 56 49 48 50 43 Z', false, 56, 43, -stroke * 0.3);
  limb('M20 37 C11 35 4 39 2 45 C10 48 18 46 25 41 Z', false, 22, 39, stroke * 0.22);
  solid(c, box, { bulge: 7, detail: 0.8, gloss: 0.4 }, (l) => {
    const head = 'M68 30 C77 19 96 16 101 26 C104 35 96 40 84 38 L70 43 Z';
    fill(l, head, gradient(l, 19, 42, '#93a35c', '#b9bd7c'));
    l.save();
    l.clip(new Path2D(head));
    for (const [x, y, s] of [[80, 24, 3.4], [87, 22, 3.2], [94, 22, 2.6], [75, 29, 3], [81, 30, 2.6], [73, 35, 2.4], [79, 35, 2]]) blob(l, x, y, s, s * 0.8, '#5a6a34');
    line(l, 'M102 32 C97 33 93 33 89 31', '#3a4422', 1.2);
    l.restore();
  });
  blob(c, 93, 26.5, 2.9, 2.8, '#2e361a');
  blob(c, 93.3, 26.4, 2.2, 2.1, '#120f08');
  blob(c, 92.6, 25.6, 0.8, 0.7, '#ffffff');
  solid(c, box, { bulge: 4, detail: 0.4 }, (l) => fill(l, 'M16 38 C30 52 60 52 74 38 C64 55 28 55 16 38 Z', '#e6d9a0'));
  const shell = 'M14 39 C17 11 42 4 58 10 C72 17 77 30 74 38 C58 49 30 49 14 39 Z';
  solid(c, box, { bulge: 15, detail: 1, gloss: 0.7, shine: 30, shadow: 1.5 }, (l) => {
    fill(l, shell, '#4a3416');
    l.save();
    l.clip(new Path2D(shell));
    const r = scatter(12);
    for (const [x, y, w, h] of [[16.5, 23, 10, 8.4], [31.5, 14.5, 10, 8.4], [46.5, 6, 10, 8.4], [61.5, 14.5, 10, 8.4], [76.5, 23, 10, 8.4], [31.5, 31.5, 10, 8.4], [46.5, 23, 10, 8.4], [61.5, 31.5, 10, 8.4], [16.5, 40, 10, 8.4], [46.5, 40, 10, 8.4], [76.5, 40, 10, 8.4], [31.5, 48.5, 10, 8.4], [61.5, 48.5, 10, 8.4]]) {
      const plate = `M${x - w} ${y} L${x - w * 0.5} ${y - h} L${x + w * 0.5} ${y - h} L${x + w} ${y} L${x + w * 0.5} ${y + h} L${x - w * 0.5} ${y + h} Z`;
      const g = l.createRadialGradient(x, y, 0.5, x, y, w);
      g.addColorStop(0, '#d9a552');
      g.addColorStop(0.6, '#a87a34');
      g.addColorStop(1, '#7a5522');
      fill(l, plate, g);
      l.save();
      l.clip(new Path2D(plate));
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TURN + r() * 0.3;
        line(l, `M${x + Math.cos(a) * 1.6} ${y + Math.sin(a) * 1.6} L${x + Math.cos(a) * w} ${y + Math.sin(a) * w}`, r() < 0.5 ? 'rgba(70,40,10,0.6)' : 'rgba(255,214,130,0.45)', 0.8);
      }
      l.restore();
    }
    l.restore();
  });
  limb('M34 40 C24 45 9 53 5 61 C22 62 38 53 46 45 Z', true, 40, 42, stroke * 0.34);
}

export const ANEMONE = { width: 150, height: 92, foot: 84 };

/** A sea anemone: a fleshy column under a crown of swaying, bulb-tipped arms. */
export function paintAnemone(c: Ctx, phase = 0) {
  const box = [0, 0, ANEMONE.width, ANEMONE.height] as const;
  const X = ANEMONE.width / 2;
  const base = ANEMONE.foot;
  solid(c, box, { bulge: 9, detail: 0.7, gloss: 0.3 }, (l) => {
    const foot = `M${X - 30} ${base + 2} C${X - 24} ${base - 10} ${X - 26} ${base - 16} ${X - 31} ${base - 24} L${X + 31} ${base - 24} C${X + 26} ${base - 16} ${X + 24} ${base - 10} ${X + 30} ${base + 2} C${X + 14} ${base + 7} ${X - 14} ${base + 7} ${X - 30} ${base + 2} Z`;
    fill(l, foot, gradient(l, base - 24, base + 4, '#a8406e', '#7c2a56'));
    for (let i = -4; i <= 4; i++) line(l, `M${X + i * 6.4} ${base - 22} Q${X + i * 5} ${base - 8} ${X + i * 6.6} ${base + 4}`, 'rgba(255,170,200,0.35)', 1.6);
  });
  const row = (count: number, length: number, thick: number, colours: [string, string, string], lift: number, spread: number, wide: number) => {
    const arms = Array.from({ length: count }, (_, i) => {
      const t = i / (count - 1) - 0.5;
      const sway = Math.sin(TURN * phase + i * 0.8 + count);
      const reach = length * (0.88 + 0.12 * Math.sin(i * 5.3 + count));
      return spine([X + t * wide, base - lift], -Math.PI / 2 + t * spread + sway * 0.05, reach, sway * 0.3, -t * 0.9 + sway * 0.25);
    });
    // Odd and even arms lie on layers of their own, so neighbours stay apart.
    for (const half of [0, 1]) {
      const mine = arms.filter((_, i) => i % 2 === half);
      solid(c, around(mine.flat(), thick), { bulge: thick * 0.5, detail: 0.3, gloss: 0.35, shadow: 2 }, (l) => {
        for (const path of mine) {
          const [x, y] = path[36];
          const g = l.createLinearGradient(path[0][0], path[0][1], x, y);
          g.addColorStop(0, colours[0]);
          g.addColorStop(1, colours[1]);
          l.strokeStyle = g;
          // Thick at the root, slim before the bulb.
          for (const [upTo, width] of [[14, 1.15], [25, 0.92], [36, 0.68]]) {
            l.lineWidth = thick * width;
            l.stroke(new Path2D(through(path.slice(0, upTo + 1))));
          }
          blob(l, x, y, thick * 0.58, thick * 0.58, colours[2]);
        }
      });
    }
  };
  row(16, 52, 4.6, ['#4a2468', '#8a50ae', '#b57ad8'], 20, 2.8, 48);
  row(15, 43, 4.8, ['#7a2c78', '#b4509c', '#e08cc6'], 19, 2.8, 50);
  row(13, 33, 5, ['#a03c78', '#dc76aa', '#f4aacb'], 18, 2.8, 50);
  row(11, 22, 5, ['#b84c80', '#f092b8', '#ffc8da'], 15, 2.7, 44);
}

export const CUCUMBER = { width: 92, height: 38 };

/** Z4: a sea cucumber resting on the bed, mouth to the right. */
export function paintCucumber(c: Ctx) {
  const box = [0, 0, CUCUMBER.width, CUCUMBER.height] as const;
  const r = scatter(19);
  // Feeding arms spread from the mouth.
  solid(c, box, { bulge: 1.4, gloss: 0.4 }, (l) => {
    for (let i = 0; i < 9; i++) {
      const a = -1.35 + (i / 8) * 2.5;
      const [x, y] = [77 + Math.cos(a) * 10, 21 + Math.sin(a) * 10];
      line(l, `M76 21 Q${77 + Math.cos(a) * 6} ${20 + Math.sin(a) * 6} ${x} ${y}`, '#e8a24a', 1.8);
      for (const turn of [-0.7, 0, 0.7]) line(l, `M${x} ${y} l${Math.cos(a + turn) * 3} ${Math.sin(a + turn) * 3}`, '#ffd98a', 1.2);
    }
  });
  const body = 'M5 26 C2 16 12 9 25 9 C38 6 50 10 62 9 C73 9 81 14 80 22 C79 31 68 34 55 33 C41 36 28 34 18 34 C10 34 6 31 5 26 Z';
  solid(c, box, { bulge: 11, detail: 1.3, gloss: 0.6, shadow: 1 }, (l) => {
    fill(l, body, gradient(l, 8, 34, '#8e3b2e', '#a9503a', '#d99a68'));
    l.save();
    l.clip(new Path2D(body));
    for (let i = 0; i < 11; i++) line(l, `M${10 + i * 6.6} 6 q3 14 0 30`, 'rgba(70,18,18,0.28)', 1.4);
    for (let i = 0; i < 120; i++) blob(l, 4 + r() * 78, 8 + r() * 26, 0.5 + r(), 0.5 + r() * 0.8, r() < 0.5 ? 'rgba(80,22,20,0.55)' : 'rgba(255,190,130,0.5)');
    l.restore();
  });
  // Blunt spines along the back, and tube feet below.
  solid(c, box, { bulge: 1.8, gloss: 0.6, shadow: 1 }, (l) => {
    for (const [row, y, count] of [[0, 11, 9], [1, 18, 10], [2, 25, 9]]) {
      for (let i = 0; i < count; i++) {
        const x = 13 + (i + (row % 2) * 0.5) * 6.7 + (r() - 0.5) * 4;
        const h = 2.2 + r() * 2.6;
        const at = y + (r() - 0.5) * 4;
        fill(l, `M${x - 2.6} ${at + 2} Q${x - 1} ${at - h} ${x + 0.8} ${at - h} Q${x + 1.8} ${at - 1} ${x + 2.6} ${at + 2} Z`, gradient(l, at - h, at + 2, '#f2b884', '#a9503a'));
      }
    }
  });
  for (let i = 0; i < 12; i++) blob(c, 16 + i * 5, 34, 1.4, 1.4, '#a8745a');
}
