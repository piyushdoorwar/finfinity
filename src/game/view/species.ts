/** Fish portraits, painted from reference photos. Pure canvas, so menus can use them too. */
import type { FishKind } from '../rules/types';
import { solid } from './relief';

type Ctx = CanvasRenderingContext2D;

/** Every fish is drawn facing right in a box 200 units long. */
interface Look {
  height: number;
  body: string;
  /** Tail and fins, painted behind the body. */
  fins: string[];
  pectoral: string;
  /** Body colours from back to belly. */
  skin: string[];
  fin: [string, string];
  edge: string;
  eye: { x: number; y: number; r: number; iris: string };
  mouth: string;
  gill: string;
  scales?: number;
  marks?: (c: Ctx) => void;
  finMarks?: (c: Ctx) => void;
}

/** Repeatable scatter, so a speckled fish looks the same every time. */
export function scatter(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

export const fill = (c: Ctx, d: string, style: string | CanvasGradient, stroke?: string, width = 1) => {
  const p = new Path2D(d);
  c.fillStyle = style;
  c.fill(p);
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.stroke(p);
  }
};

export const line = (c: Ctx, d: string, stroke: string, width: number) => {
  c.strokeStyle = stroke;
  c.lineWidth = width;
  c.stroke(new Path2D(d));
};

export const blob = (c: Ctx, x: number, y: number, rx: number, ry: number, style: string | CanvasGradient, turn = 0) => {
  c.fillStyle = style;
  c.beginPath();
  c.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  c.fill();
};

export const gradient = (c: Ctx, y0: number, y1: number, ...stops: string[]) => {
  const g = c.createLinearGradient(0, y0, 0, y1);
  stops.forEach((colour, i) => g.addColorStop(i / (stops.length - 1), colour));
  return g;
};

export const speckle = (c: Ctx, seed: number, count: number, x0: number, x1: number, y0: number, y1: number, size: number, colour: string) => {
  const r = scatter(seed);
  for (let i = 0; i < count; i++) blob(c, x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), size * (0.4 + r()), size * (0.3 + r() * 0.8), colour, r() * 3);
};

export const LOOKS = {
  tigerbarb: {
    height: 104,
    body: 'M44 50 C62 36 84 14 112 14 C142 14 176 38 198 58 C180 68 158 86 122 88 C90 90 66 74 44 66 Z',
    fins: [
      'M50 52 C34 44 18 26 4 22 C10 38 18 50 22 58 C18 66 10 82 4 94 C20 90 36 72 50 64 Z',
      'M84 30 C88 14 92 4 100 1 C112 8 124 14 132 18 Z',
      'M74 76 C74 92 70 100 64 102 C80 102 94 94 102 86 Z',
      'M122 86 C122 96 116 104 108 104 C124 106 136 96 140 86 Z',
    ],
    pectoral: 'M140 66 C128 66 112 72 108 84 C122 86 136 78 142 70 Z',
    skin: ['#8a6a2a', '#dcb968', '#f6e3a6', '#fbf6e2'],
    fin: ['#ff6a2a', 'rgba(255,196,130,0.55)'],
    edge: '#6b5326',
    eye: { x: 170, y: 50, r: 9.5, iris: '#e9d9a0' },
    mouth: 'M197 59 L184 62',
    gill: 'M156 32 C146 46 146 68 156 80',
    scales: 9,
    marks: (c) => {
      for (const d of ['M164 0 L178 0 L172 110 L160 110 Z', 'M124 0 L142 0 L122 110 L104 110 Z', 'M84 0 L98 0 L88 110 L76 110 Z', 'M46 0 L56 0 L54 110 L45 110 Z']) fill(c, d, 'rgba(18,20,18,0.93)');
    },
  },
  platy: {
    height: 100,
    body: 'M58 46 C78 32 104 22 134 22 C164 24 186 42 199 54 C188 66 166 82 134 84 C102 86 78 70 58 68 Z',
    fins: [
      'M62 46 C46 40 28 26 8 26 C14 42 16 70 8 90 C28 90 46 76 62 68 Z',
      'M78 34 C74 16 84 6 100 8 C112 16 120 22 122 26 Z',
      'M82 74 C76 88 72 96 66 100 C84 100 98 90 102 80 Z',
      'M124 82 C122 92 116 98 110 98 C124 102 136 92 138 82 Z',
    ],
    pectoral: 'M146 62 C134 62 122 70 120 80 C132 82 144 74 148 66 Z',
    skin: ['#e98d14', '#ffb52e', '#f4f1ee', '#ffffff'],
    fin: ['#ffc21a', 'rgba(255,240,200,0.5)'],
    edge: '#a5661c',
    eye: { x: 172, y: 46, r: 9, iris: '#ffd36a' },
    mouth: 'M198 54 L188 58',
    gill: 'M154 34 C146 46 146 66 154 76',
    scales: 8,
    marks: (c) => {
      const head = c.createLinearGradient(130, 0, 200, 0);
      head.addColorStop(0, 'rgba(255,150,20,0)');
      head.addColorStop(0.5, '#ff7a12');
      head.addColorStop(1, '#ee3d0c');
      c.fillStyle = head;
      c.fillRect(130, 0, 70, 100);
      blob(c, 66, 56, 22, 26, 'rgba(255,183,20,0.95)');
      speckle(c, 7, 46, 66, 138, 30, 68, 2.6, 'rgba(24,30,52,0.82)');
      speckle(c, 23, 16, 60, 82, 44, 72, 3.4, 'rgba(20,18,20,0.9)');
    },
    finMarks: (c) => {
      speckle(c, 31, 22, 14, 52, 32, 86, 2.8, 'rgba(20,18,20,0.85)');
      line(c, 'M8 26 C14 42 16 70 8 90', '#14120f', 7);
    },
  },
  clownfish: {
    height: 112,
    body: 'M48 50 C66 34 92 22 126 22 C164 24 190 46 198 62 C188 80 160 94 124 92 C92 90 68 76 48 70 Z',
    fins: [
      'M52 52 C40 36 14 32 8 48 C4 60 4 68 10 78 C20 94 42 86 52 68 Z',
      'M76 36 C76 14 96 10 108 22 C114 6 142 6 154 28 Z',
      'M76 76 C68 96 84 108 100 102 C110 96 110 90 108 86 Z',
      'M124 88 C122 106 134 112 146 102 C152 96 152 90 150 86 Z',
    ],
    pectoral: 'M136 56 C118 54 108 70 116 82 C130 88 142 76 142 62 Z',
    skin: ['#d9540a', '#ff7d0c', '#ff8f14', '#ffb02a'],
    fin: ['#ff8410', '#ff9a1f'],
    edge: '#141012',
    eye: { x: 172, y: 52, r: 8, iris: '#3a1a08' },
    mouth: 'M197 64 L186 68',
    gill: 'M158 34 C150 48 150 70 158 84',
    marks: (c) => {
      for (const d of [
        'M152 0 C166 30 140 56 166 112 L144 112 C122 70 150 36 138 0 Z',
        'M94 0 C112 32 122 48 108 62 C98 74 100 92 106 112 L80 112 C78 78 92 66 88 48 C86 30 80 16 72 0 Z',
        'M52 30 L66 30 C60 52 60 68 66 92 L52 92 Z',
      ]) fill(c, d, '#fdfbf6', '#141012', 5);
    },
    finMarks: (c) => {
      for (const d of ['M52 52 C40 36 14 32 8 48 C4 60 4 68 10 78 C20 94 42 86 52 68', 'M76 36 C76 14 96 10 108 22 C114 6 142 6 154 28', 'M76 76 C68 96 84 108 100 102', 'M124 88 C122 106 134 112 146 102']) line(c, d, '#141012', 8);
    },
  },
  bluetang: {
    height: 116,
    body: 'M44 54 C60 34 90 14 128 14 C164 16 188 44 199 68 C190 82 172 102 130 104 C92 104 62 84 44 66 Z',
    fins: [
      'M48 54 L8 34 C16 50 16 72 8 90 L48 68 Z',
      'M62 36 C80 10 128 0 168 28 L150 30 C118 16 88 24 62 36 Z',
      'M64 82 C82 108 124 118 156 98 L140 96 C110 104 86 94 64 82 Z',
    ],
    pectoral: 'M142 66 C126 62 108 66 104 74 C118 82 134 80 142 72 Z',
    skin: ['#1553c8', '#2b86ee', '#48a8f6', '#7cc4f8'],
    fin: ['#123a9c', '#1a55c4'],
    edge: '#08143c',
    eye: { x: 172, y: 52, r: 9, iris: '#20345f' },
    mouth: 'M198 68 L188 72',
    gill: 'M154 36 C142 54 144 78 154 92',
    marks: (c) => {
      fill(c, 'M170 40 C150 14 90 14 62 42 C52 52 46 56 40 58 L40 66 C62 70 84 62 96 70 C112 80 142 76 148 56 C152 40 134 32 112 34 C92 36 84 46 90 54 C98 62 130 60 134 48 C154 40 162 44 170 52 Z', '#0a1030');
      blob(c, 112, 48, 25, 12, '#5cb4f4');
      speckle(c, 41, 60, 164, 194, 40, 84, 1.1, 'rgba(8,16,48,0.75)');
    },
    finMarks: (c) => {
      fill(c, 'M48 56 L8 34 C16 50 16 72 8 90 L48 68 Z', '#ffd814');
      line(c, 'M8 34 L48 55 M8 90 L48 67', '#0a1030', 6);
    },
  },
  anthias: {
    height: 108,
    body: 'M48 52 C68 34 96 24 130 24 C162 26 186 42 198 58 C186 74 162 90 126 90 C94 88 70 74 48 66 Z',
    fins: [
      'M52 52 C36 40 24 20 2 10 C14 34 24 50 28 58 C22 70 14 90 2 106 C24 96 38 76 52 66 Z',
      'M74 36 C80 16 106 12 116 16 L122 0 C128 10 130 16 132 20 C142 20 152 24 156 30 Z',
      'M72 76 C68 94 68 102 62 106 C86 104 98 94 100 84 Z',
      'M128 88 C130 100 126 108 118 108 C138 108 150 98 150 84 Z',
    ],
    pectoral: 'M140 62 C126 60 106 70 104 88 C122 88 140 76 144 66 Z',
    skin: ['#c8582a', '#e3a02a', '#cfd23a', '#f6d0c8'],
    fin: ['#ee5a3a', 'rgba(255,190,90,0.7)'],
    edge: '#8a3020',
    eye: { x: 172, y: 48, r: 10, iris: '#ff9a2a' },
    mouth: 'M197 59 L184 64',
    gill: 'M156 34 C146 50 148 70 158 82',
    scales: 7,
    marks: (c) => {
      const head = c.createLinearGradient(140, 0, 200, 0);
      head.addColorStop(0, 'rgba(244,170,180,0)');
      head.addColorStop(0.6, 'rgba(250,180,180,0.95)');
      head.addColorStop(1, '#ee5570');
      c.fillStyle = head;
      c.fillRect(140, 0, 60, 108);
      line(c, 'M194 54 C174 50 160 62 132 66', '#ff6a1a', 6);
      blob(c, 114, 52, 10, 11, '#b8246c');
    },
    finMarks: (c) => {
      blob(c, 4, 10, 7, 4, '#f4e23a', 0.8);
      blob(c, 4, 106, 7, 4, '#f4e23a', -0.8);
    },
  },
  carp: {
    height: 108,
    body: 'M38 50 C56 40 72 20 112 16 C150 16 176 38 196 56 C201 62 200 70 192 72 C180 80 158 94 116 94 C78 92 58 74 38 68 Z',
    fins: [
      'M42 52 C30 44 18 28 4 24 C10 44 18 54 20 60 C14 70 10 82 6 96 C22 90 34 74 42 68 Z',
      'M70 28 C72 8 84 2 92 2 C104 14 124 16 140 20 Z',
      'M62 76 C54 90 52 98 48 102 C68 102 80 92 84 86 Z',
      'M100 92 C96 102 90 106 82 108 C104 110 118 100 122 92 Z',
    ],
    pectoral: 'M144 72 C130 70 108 80 98 100 C122 100 142 88 148 76 Z',
    skin: ['#2a2410', '#6e5a26', '#a8873a', '#d9c488'],
    fin: ['#3a3020', 'rgba(130,105,60,0.85)'],
    edge: '#241c0c',
    eye: { x: 171, y: 49, r: 6.5, iris: '#e8c85a' },
    mouth: 'M199 62 C192 66 186 66 182 70 M192 72 C190 78 186 78 185 82',
    gill: 'M154 34 C138 50 140 74 154 86',
    scales: 10,
  },
  grasscarp: {
    height: 92,
    body: 'M38 40 C70 30 92 18 126 18 C162 20 188 34 198 46 C200 52 196 58 188 60 C176 68 152 78 116 78 C82 76 60 62 38 56 Z',
    fins: [
      'M42 42 C30 34 18 22 4 20 C10 34 18 44 20 48 C14 56 10 66 6 78 C22 74 34 62 42 54 Z',
      'M82 26 C86 8 96 2 104 2 C110 12 116 18 122 20 Z',
      'M68 66 C62 78 58 86 54 90 C72 90 84 80 88 74 Z',
      'M108 76 C106 86 100 90 94 92 C112 92 122 84 124 76 Z',
    ],
    pectoral: 'M148 58 C136 58 118 68 112 84 C132 82 146 70 152 62 Z',
    skin: ['#39401c', '#74702a', '#b7a552', '#e8e2c4'],
    fin: ['#5a5430', 'rgba(170,150,90,0.8)'],
    edge: '#2c2e14',
    eye: { x: 176, y: 38, r: 6, iris: '#d8c060' },
    mouth: 'M199 50 L184 54',
    gill: 'M160 26 C148 40 150 62 162 72',
    scales: 8,
  },
  angelfish: {
    height: 140,
    body: 'M46 70 C54 38 88 12 126 14 C156 18 172 46 186 60 L199 68 C200 72 198 74 192 74 C178 94 152 126 112 126 C78 124 52 100 46 70 Z',
    fins: [
      'M50 58 C34 48 18 52 6 58 C2 68 2 76 8 88 C22 94 38 86 50 82 Z',
      'M54 52 C58 20 92 2 130 10 L140 20 C104 18 74 30 54 52 Z',
      'M54 88 C54 120 86 140 118 132 L132 122 C100 124 72 110 54 88 Z',
    ],
    pectoral: 'M136 76 C122 72 112 84 116 96 C128 98 138 88 140 80 Z',
    skin: ['#c8620c', '#f08a10', '#ff9c14', '#ffb428'],
    fin: ['#10123a', '#1c2060'],
    edge: '#0c0e2a',
    eye: { x: 170, y: 54, r: 7.5, iris: '#2a3a7a' },
    mouth: 'M199 70 L190 71',
    gill: 'M152 36 C140 58 142 86 150 104',
    marks: (c) => {
      for (let i = 0; i < 6; i++) {
        const x = 62 + i * 20;
        const d = `M${x} 0 C${x + 24} 36 ${x + 26} 92 ${x + 2} 140`;
        line(c, d, '#0a0c24', 10);
        line(c, d, '#3aa0ff', 4);
      }
      fill(c, 'M150 20 C176 30 178 46 170 50 C160 44 152 34 140 30 Z', '#0a0c24', '#3aa0ff', 3);
      blob(c, 58, 66, 16, 34, 'rgba(10,10,36,0.92)');
    },
    finMarks: (c) => {
      fill(c, 'M50 58 C34 48 18 52 6 58 C2 68 2 76 8 88 C22 94 38 86 50 82 Z', '#ffd016');
      for (let i = 0; i < 4; i++) line(c, `M${58 + i * 6} ${96 + i * 7} C${80 + i * 8} ${122 + i * 4} ${104 + i * 5} ${128} ${126} ${122 + i}`, i % 2 ? '#ff8a14' : '#3aa0ff', 2.5);
    },
  },
} satisfies Record<string, Look>;

export type Species = keyof typeof LOOKS;

/** Length in world units. */
export const LENGTH: Record<Species, number> = {
  tigerbarb: 46, platy: 48, clownfish: 58, bluetang: 62, anthias: 60, carp: 96, grasscarp: 104, angelfish: 66,
};

export const sizeOf = (species: Species) => ({ length: LENGTH[species], height: (LENGTH[species] * LOOKS[species].height) / 200 });

/** Where a hook holds a fish, from the middle of its body: just inside the lips. */
export function mouthOf(species: Species) {
  const look: Look = LOOKS[species];
  const [x, y] = look.mouth.slice(1).split(/[ L]/).map(Number);
  const scale = LENGTH[species] / 200;
  return { x: (x - 7 - 100) * scale, y: (y + 1 - look.height / 2) * scale };
}

/** A2: species are looks only. */
export const SWIMMERS: Partial<Record<FishKind, Species[]>> = {
  small: ['tigerbarb', 'platy'],
  reef: ['clownfish', 'bluetang', 'anthias'],
  large: ['carp', 'grasscarp'],
  angel: ['angelfish'],
};

/** Paints a fish into the box (0, 0)-(200, height). */
export function paintSpecies(c: Ctx, species: Species) {
  const look: Look = LOOKS[species];
  const h = look.height;
  const box = [0, 0, 200, h] as const;
  c.lineJoin = 'round';
  c.lineCap = 'round';

  const fin = (l: Ctx, d: string) => {
    const g = l.createLinearGradient(100, h / 2, 0, 0);
    g.addColorStop(0, look.fin[0]);
    g.addColorStop(1, look.fin[1]);
    fill(l, d, g, look.edge, 1.2);
    // Fin rays fan out from the body: a raised spine with a fold beside each.
    l.save();
    l.clip(new Path2D(d));
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      line(l, `M110 ${h / 2} l${Math.cos(a) * 180} ${Math.sin(a) * 180}`, i % 2 ? 'rgba(255,255,255,0.3)' : 'rgba(30,10,10,0.2)', 1.5);
    }
    l.restore();
  };
  solid(c, box, { bulge: 5, depth: 0.8, detail: 1.1, gloss: 0.3 }, (l) => {
    look.fins.forEach((d) => fin(l, d));
    if (!look.finMarks) return;
    const all = new Path2D();
    look.fins.forEach((d) => all.addPath(new Path2D(d)));
    l.save();
    l.clip(all);
    look.finMarks(l);
    l.restore();
  });

  solid(c, box, { bulge: h * 0.24, detail: 0.9, gloss: 0.7, shine: 30, shadow: 3 }, (l) => {
    const skin = l.createLinearGradient(0, h * 0.14, 0, h * 0.86);
    look.skin.forEach((colour, i) => skin.addColorStop(i / (look.skin.length - 1), colour));
    fill(l, look.body, skin);
    l.save();
    l.clip(new Path2D(look.body));
    look.marks?.(l);
    if (look.scales) {
      const s = look.scales;
      for (let row = 0, y = 0; y < h; row++, y += s * 0.8) {
        for (let x = 44 + (row % 2) * s * 0.5; x < 152; x += s) {
          line(l, `M${x} ${y - s * 0.55} a${s * 0.6} ${s * 0.6} 0 0 0 0 ${s * 1.1}`, 'rgba(30,20,0,0.3)', 1.1);
          line(l, `M${x + 1.8} ${y - s * 0.4} a${s * 0.5} ${s * 0.5} 0 0 0 0 ${s * 0.8}`, 'rgba(255,250,210,0.34)', 1);
        }
      }
    } else speckle(l, 15, 260, 44, 196, 8, h - 8, 0.8, 'rgba(255,255,255,0.22)');
    // The back is darker than the belly, as on any fish.
    l.fillStyle = gradient(l, h * 0.12, h * 0.5, 'rgba(0,10,30,0.34)', 'rgba(0,10,30,0)');
    l.fillRect(0, 0, 200, h);
    // The gill plate stands a little proud of the flank.
    l.translate(-3, 0);
    line(l, look.gill, 'rgba(0,10,25,0.3)', 5);
    l.translate(5, 0);
    line(l, look.gill, 'rgba(255,255,255,0.4)', 2.4);
    l.translate(-2, 0);
    line(l, look.gill, 'rgba(0,0,0,0.4)', 1.4);
    line(l, look.mouth, look.edge, 2.6);
    l.restore();
    line(l, look.body, look.edge, 1);
  });

  // The near fin floats clear of the body and shades it.
  solid(c, box, { bulge: 5, detail: 1.1, gloss: 0.4, shadow: 4, opacity: 0.95 }, (l) => fin(l, look.pectoral));

  const { x, y, r, iris } = look.eye;
  solid(c, [x - r - 6, y - r - 6, r * 2 + 12, r * 2 + 12], { bulge: 3, depth: 0.7 }, (l) => blob(l, x, y, r + 2.4, r + 2.4, look.edge));
  const ball = c.createRadialGradient(x, y, r * 0.4, x, y, r);
  ball.addColorStop(0, iris);
  ball.addColorStop(0.7, iris);
  ball.addColorStop(1, 'rgba(20,10,10,0.85)');
  blob(c, x, y, r, r, iris);
  blob(c, x, y, r, r, ball);
  blob(c, x + 0.8, y, r * 0.6, r * 0.6, '#07090d');
  // The wet dome over it: a window of sky above, the bed's glow below.
  blob(c, x + r * 0.28, y - r * 0.4, r * 0.32, r * 0.25, 'rgba(255,255,255,0.95)', -0.5);
  blob(c, x - r * 0.1, y + r * 0.52, r * 0.42, r * 0.15, 'rgba(190,240,255,0.5)', 0.2);
}
