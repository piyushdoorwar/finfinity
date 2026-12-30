import * as Phaser from 'phaser';
import { WATER_Y, WORLD } from '../rules/config';

/** Textures are painted at twice world size so they stay sharp when scaled up. */
export const RES = 2;
export const SLICES = 18;

type Ctx = CanvasRenderingContext2D;

function paint(scene: Phaser.Scene, key: string, width: number, height: number, draw: (c: Ctx) => void) {
  const texture = scene.textures.createCanvas(key, width * RES, height * RES)!;
  const c = texture.context;
  c.scale(RES, RES);
  draw(c);
  texture.refresh();
  return texture;
}

/** Repeatable scatter for scenery. */
function scatter(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

const gradient = (c: Ctx, y0: number, y1: number, ...stops: string[]) => {
  const g = c.createLinearGradient(0, y0, 0, y1);
  stops.forEach((colour, i) => g.addColorStop(i / (stops.length - 1), colour));
  return g;
};

const path = (c: Ctx, d: () => void, fill: string | CanvasGradient, stroke?: string, width = 1) => {
  c.beginPath();
  d();
  c.fillStyle = fill;
  c.fill();
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.stroke();
  }
};

/** Body length and height in world units. Fish face right; the nose is at the right edge. */
export const FISH_ART = {
  small: { length: 46, height: 26 },
  reef: { length: 58, height: 40 },
  large: { length: 92, height: 60 },
};
export type Swimmer = keyof typeof FISH_ART;

const PALETTE = {
  reef: { back: '#8c1f4a', side: '#ef5b74', belly: '#ffd2c2', fin: '#ff8a5c', stripe: '#ffffff', edge: '#5a0f2e' },
  small: { back: '#2f6f9f', side: '#b9dcef', belly: '#f6fbff', fin: '#6fb0d4', stripe: '#4fd1e0', edge: '#1d4766' },
  large: { back: '#a4461a', side: '#f4a62a', belly: '#ffe9a8', fin: '#e8702a', stripe: '#c96a12', edge: '#6e2c0d' },
};

function paintFish(c: Ctx, kind: Swimmer) {
  const { length: L, height: H } = FISH_ART[kind];
  const p = PALETTE[kind];
  const mid = H / 2;
  const deep = kind === 'small' ? 0.34 : 0.4;
  c.lineJoin = 'round';

  // Tail.
  path(c, () => {
    c.moveTo(L * 0.24, mid);
    c.quadraticCurveTo(L * 0.1, mid - H * 0.12, 1, mid - H * 0.42);
    c.quadraticCurveTo(L * 0.11, mid, 1, mid + H * 0.42);
    c.quadraticCurveTo(L * 0.1, mid + H * 0.12, L * 0.24, mid);
  }, p.fin, p.edge);
  // Back and belly fins.
  path(c, () => {
    c.moveTo(L * 0.4, mid - H * deep * 0.8);
    c.quadraticCurveTo(L * 0.5, 0, L * 0.68, mid - H * deep * 0.9);
  }, p.fin, p.edge);
  path(c, () => {
    c.moveTo(L * 0.44, mid + H * deep * 0.8);
    c.quadraticCurveTo(L * 0.46, H, L * 0.62, mid + H * deep * 0.85);
  }, p.fin, p.edge);

  const body = () => {
    c.moveTo(L * 0.18, mid);
    c.bezierCurveTo(L * 0.34, mid - H * deep * 1.2, L * 0.8, mid - H * deep * 1.25, L - 1, mid + H * 0.03);
    c.bezierCurveTo(L * 0.8, mid + H * deep * 1.25, L * 0.34, mid + H * deep * 1.1, L * 0.18, mid);
  };
  path(c, body, gradient(c, mid - H * deep, mid + H * deep, p.back, p.side, p.belly));

  c.save();
  c.beginPath();
  body();
  c.clip();
  // Scales, then the flank stripe.
  const scale = L * 0.055;
  c.strokeStyle = 'rgba(255,255,255,0.35)';
  c.lineWidth = 0.6;
  for (let row = 0, y = mid - H * deep; y < mid + H * deep * 0.5; row++, y += scale * 0.9) {
    for (let x = L * 0.2 + (row % 2) * scale * 0.5; x < L * 0.68; x += scale) {
      c.beginPath();
      c.arc(x, y, scale * 0.55, -Math.PI / 2.4, Math.PI / 2.4);
      c.stroke();
    }
  }
  c.strokeStyle = p.stripe;
  c.globalAlpha = 0.6;
  c.lineWidth = H * 0.05;
  c.beginPath();
  c.moveTo(L * 0.18, mid);
  c.quadraticCurveTo(L * 0.55, mid - H * 0.08, L * 0.76, mid);
  c.stroke();
  c.restore();

  if (kind === 'reef') {
    c.save();
    c.beginPath();
    body();
    c.clip();
    for (const x of [0.36, 0.55]) {
      path(c, () => c.ellipse(L * x, mid, L * 0.045, H * 0.5, 0.12, 0, Math.PI * 2), 'rgba(255,255,255,0.9)', p.edge, 0.8);
    }
    c.restore();
  }
  path(c, body, 'transparent', p.edge, 1);
  // Gill, pectoral fin, eye and mouth.
  c.strokeStyle = p.edge;
  c.lineWidth = 1;
  c.beginPath();
  c.arc(L * 0.64, mid, H * 0.26, -0.9, 0.9);
  c.stroke();
  path(c, () => {
    c.moveTo(L * 0.66, mid + H * 0.06);
    c.quadraticCurveTo(L * 0.52, mid + H * 0.34, L * 0.5, mid + H * 0.16);
    c.quadraticCurveTo(L * 0.56, mid + H * 0.08, L * 0.66, mid + H * 0.06);
  }, p.fin, p.edge, 0.7);
  const eye = H * (kind === 'small' ? 0.12 : 0.095);
  path(c, () => c.arc(L * 0.83, mid - H * 0.07, eye, 0, Math.PI * 2), '#ffffff', p.edge, 0.8);
  path(c, () => c.arc(L * 0.84, mid - H * 0.07, eye * 0.6, 0, Math.PI * 2), '#101820');
  path(c, () => c.arc(L * 0.855, mid - H * 0.1, eye * 0.22, 0, Math.PI * 2), '#ffffff');
  c.beginPath();
  c.moveTo(L - 2, mid + H * 0.06);
  c.lineTo(L * 0.9, mid + H * 0.11);
  c.stroke();
}

function paintSky(c: Ctx) {
  c.fillStyle = gradient(c, 0, WATER_Y, '#5fb4e8', '#bfe8f2', '#ffe9c4');
  c.fillRect(0, 0, WORLD.width, WATER_Y);
  const sun = c.createRadialGradient(668, 40, 4, 668, 40, 70);
  sun.addColorStop(0, 'rgba(255,252,224,1)');
  sun.addColorStop(0.3, 'rgba(255,232,150,0.9)');
  sun.addColorStop(1, 'rgba(255,220,130,0)');
  c.fillStyle = sun;
  c.fillRect(590, 0, 160, WATER_Y);
  const ridge = (base: number, height: number, colour: string, seed: number) => {
    const rnd = scatter(seed);
    path(c, () => {
      c.moveTo(0, WATER_Y);
      c.lineTo(0, base);
      for (let x = 0; x < WORLD.width; x += 100) c.quadraticCurveTo(x + 50, base - rnd() * height, x + 100, base);
      c.lineTo(WORLD.width, WATER_Y);
    }, colour);
  };
  ridge(92, 62, '#8fc3b8', 11);
  ridge(102, 40, '#4f9a80', 29);
  const rnd = scatter(5);
  for (let x = 4; x < WORLD.width; x += 9 + rnd() * 12) {
    const h = 6 + rnd() * 12;
    path(c, () => {
      c.moveTo(x - 4, WATER_Y);
      c.lineTo(x, WATER_Y - h);
      c.lineTo(x + 4, WATER_Y);
    }, '#2f6e58');
  }
}

function paintDeep(c: Ctx) {
  const floor = WORLD.height - WATER_Y;
  c.fillStyle = gradient(c, 0, floor, '#35c4b4', '#1a8696', '#0f5272', '#07243f');
  c.fillRect(0, 0, WORLD.width, floor);
  // Distant reef silhouettes.
  const rnd = scatter(17);
  for (const [base, height, colour] of [[floor - 30, 130, 'rgba(9,62,84,0.45)'], [floor - 14, 80, 'rgba(5,44,62,0.65)']] as const) {
    path(c, () => {
      c.moveTo(0, floor);
      c.lineTo(0, base - rnd() * height);
      for (let x = 0; x < WORLD.width; x += 80) c.quadraticCurveTo(x + 40, base - rnd() * height, x + 80, base - rnd() * height * 0.5);
      c.lineTo(WORLD.width, floor);
    }, colour);
  }
  path(c, () => {
    c.moveTo(0, floor);
    c.lineTo(0, floor - 22);
    for (let x = 0; x < WORLD.width; x += 160) c.quadraticCurveTo(x + 80, floor - 8 - rnd() * 34, x + 160, floor - 20);
    c.lineTo(WORLD.width, floor);
  }, gradient(c, floor - 40, floor, '#c7a66a', '#6f5838'));
  for (let i = 0; i < 260; i++) {
    c.fillStyle = rnd() < 0.5 ? 'rgba(255,236,190,0.5)' : 'rgba(60,44,26,0.5)';
    c.fillRect(rnd() * WORLD.width, floor - rnd() * 16, 2, 1.5);
  }
  for (const [x, size] of [[46, 34], [92, 18], [610, 14], [715, 40], [768, 22], [300, 12]]) {
    path(c, () => c.ellipse(x, floor - 8, size, size * 0.62, 0, Math.PI, Math.PI * 2),
      gradient(c, floor - size, floor, '#7f97a0', '#2f4752'), '#1f343e');
  }
  // Starfish and shell.
  path(c, () => {
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 4 : 11;
      const a = (i / 10) * Math.PI * 2;
      c.lineTo(520 + Math.cos(a) * r, floor - 9 + Math.sin(a) * r * 0.6);
    }
    c.closePath();
  }, '#f0765a', '#a8432f');
  path(c, () => c.arc(188, floor - 6, 9, Math.PI, Math.PI * 2), '#ffd9d0', '#b98478');
}

export const BOAT = { width: 170, height: 64, waterline: 44 };

function paintBoat(c: Ctx) {
  const hull = () => {
    c.moveTo(6, 30);
    c.quadraticCurveTo(85, 42, 164, 26);
    c.quadraticCurveTo(152, 60, 122, 60);
    c.lineTo(46, 60);
    c.quadraticCurveTo(18, 58, 6, 30);
  };
  path(c, hull, gradient(c, 26, 60, '#c56a38', '#8a3f20', '#532313'), '#3b1a0e', 1.6);
  c.strokeStyle = 'rgba(255,220,180,0.45)';
  c.lineWidth = 1;
  for (const y of [43, 51]) {
    c.beginPath();
    c.moveTo(18, y - 3);
    c.quadraticCurveTo(85, y + 5, 152, y - 6);
    c.stroke();
  }
  c.strokeStyle = '#f2c987';
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(7, 30);
  c.quadraticCurveTo(85, 42, 163, 26);
  c.stroke();
  // Bait crate.
  path(c, () => c.rect(24, 20, 22, 16), '#b98a4e', '#5a3c1c', 1.2);
  path(c, () => c.rect(24, 26, 22, 3), '#8a6233');
}

/** The fisher, drawn without arms or rod; those move and are drawn each frame. */
export const FISHER = { width: 40, height: 52 };

function paintFisher(c: Ctx) {
  path(c, () => c.roundRect(9, 24, 22, 28, 8), gradient(c, 24, 52, '#f2b632', '#c77f16'), '#6b430c', 1.2);
  path(c, () => c.arc(20, 16, 10, 0, Math.PI * 2), '#e8b48c', '#8a5a3c');
  path(c, () => c.arc(24, 15, 1.4, 0, Math.PI * 2), '#1d232b');
  path(c, () => {
    c.moveTo(21, 21);
    c.quadraticCurveTo(25, 24, 28, 20);
  }, 'transparent', '#8a5a3c', 1.2);
  path(c, () => c.ellipse(20, 9, 17, 4, 0, 0, Math.PI * 2), '#2f6b73', '#173b40');
  path(c, () => c.arc(20, 9, 10, Math.PI, Math.PI * 2), '#3b8690', '#173b40');
}

export const OYSTER = { width: 40, height: 30 };
function paintOyster(c: Ctx) {
  path(c, () => {
    c.moveTo(3, 20);
    c.bezierCurveTo(2, -4, 38, -4, 37, 20);
    c.closePath();
  }, gradient(c, 0, 22, '#8b7a92', '#4e3f57'), '#2e2336', 1.2);
  path(c, () => c.ellipse(20, 21, 18, 7, 0, 0, Math.PI), gradient(c, 20, 29, '#b7a6bd', '#5d4c66'), '#2e2336', 1.2);
  const pearl = c.createRadialGradient(17, 14, 1, 20, 17, 9);
  pearl.addColorStop(0, '#ffffff');
  pearl.addColorStop(0.55, '#f3e8ff');
  pearl.addColorStop(1, '#a9b8e0');
  path(c, () => c.arc(20, 17, 8, 0, Math.PI * 2), pearl);
}

export const BOOT = { width: 42, height: 40 };
function paintBoot(c: Ctx) {
  path(c, () => {
    c.moveTo(8, 4);
    c.lineTo(24, 3);
    c.lineTo(25, 22);
    c.quadraticCurveTo(40, 24, 39, 33);
    c.lineTo(9, 34);
    c.quadraticCurveTo(5, 20, 8, 4);
  }, gradient(c, 0, 34, '#7b6a3a', '#453a1e'), '#231d0f', 1.4);
  path(c, () => c.rect(8, 33, 32, 4), '#231d0f');
  path(c, () => c.ellipse(16, 4, 8, 2.5, 0, 0, Math.PI * 2), '#1d180c');
  c.strokeStyle = '#d8c9a0';
  c.lineWidth = 1;
  for (const y of [10, 15, 20]) {
    c.beginPath();
    c.moveTo(18, y);
    c.lineTo(25, y + 2);
    c.stroke();
  }
  path(c, () => c.ellipse(14, 26, 4, 3, 0.4, 0, Math.PI * 2), 'rgba(90,150,80,0.8)');
}

export function createArt(scene: Phaser.Scene) {
  paint(scene, 'sky', WORLD.width, WATER_Y, paintSky);
  paint(scene, 'deep', WORLD.width, WORLD.height - WATER_Y, paintDeep);
  paint(scene, 'boat', BOAT.width, BOAT.height, paintBoat);
  paint(scene, 'fisher', FISHER.width, FISHER.height, paintFisher);
  paint(scene, 'pearl', OYSTER.width, OYSTER.height, paintOyster);
  paint(scene, 'boot', BOOT.width, BOOT.height, paintBoot);
  for (const kind of ['small', 'reef', 'large'] as const) {
    const { length, height } = FISH_ART[kind];
    const texture = paint(scene, kind, length, height, (c) => paintFish(c, kind));
    // Vertical slices let the body wave without a mesh.
    const step = (length * RES) / SLICES;
    for (let i = 0; i < SLICES; i++) {
      texture.add(i, 0, i * step, 0, Math.min(step + 1.5, length * RES - i * step), height * RES);
    }
  }
}
