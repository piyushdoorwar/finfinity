/** Z1: turns flat painted shapes into raised, lit ones. Pure canvas, so menus can use it too. */

type Ctx = CanvasRenderingContext2D;

export interface Relief {
  /** How far in from the edge the surface goes on rising, in the drawing's own units. */
  bulge: number;
  /** How strongly the light models the shape; 1 is a full round. */
  depth?: number;
  /** How much light paint stands proud of dark paint. */
  detail?: number;
  /** Strength of the glint, and how tight it is. */
  gloss?: number;
  shine?: number;
}

// High, a little to the left, in front.
const LIGHT = [-0.3, -0.74, 0.6];
const HALF = (() => {
  const length = Math.hypot(LIGHT[0], LIGHT[1], LIGHT[2] + 1);
  return [LIGHT[0] / length, LIGHT[1] / length, (LIGHT[2] + 1) / length];
})();

/** Box blurs along both ways, repeated until they are close to a gaussian. */
function blur(source: Float32Array, w: number, h: number, radius: number, rounds: number) {
  const n = source.length;
  let from: Float32Array = source;
  let to: Float32Array = new Float32Array(n);
  const spare = new Float32Array(n);
  const r = Math.max(1, Math.round(radius / (rounds > 2 ? 1.7 : 1.4)));
  const scale = 1 / (2 * r + 1);
  const swap = () => ([from, to] = [to, from === source ? spare : from]);
  const sums = new Float32Array(w);
  for (let round = 0; round < rounds; round++) {
    for (let start = 0; start < n; start += w) {
      let sum = 0;
      for (let i = 0; i <= Math.min(r, w - 1); i++) sum += from[start + i];
      for (let i = 0; i < w; i++) {
        to[start + i] = sum * scale;
        if (i + r + 1 < w) sum += from[start + i + r + 1];
        if (i >= r) sum -= from[start + i - r];
      }
    }
    swap();
    // Down the columns, a whole row at a time, which memory likes far better.
    sums.fill(0);
    for (let y = 0; y <= Math.min(r, h - 1); y++) for (let x = 0; x < w; x++) sums[x] += from[y * w + x];
    for (let y = 0; y < h; y++) {
      const here = y * w;
      for (let x = 0; x < w; x++) to[here + x] = sums[x] * scale;
      if (y + r + 1 < h) for (let x = 0, k = (y + r + 1) * w; x < w; x++) sums[x] += from[k + x];
      if (y >= r) for (let x = 0, k = (y - r) * w; x < w; x++) sums[x] -= from[k + x];
    }
    swap();
  }
  return from;
}

/** Shade is cool: red falls away before green, and green before blue. */
const FALL = [1, 0.88, 0.72].map((power) => Float32Array.from({ length: 257 }, (_, i) => (i / 256) ** power));
const SUN = [255, 250, 226];
const DEEP = [40, 130, 170];

/** Lights the pixels in place. `bulge` is in pixels here. */
export function relief(data: Uint8ClampedArray, w: number, h: number, { bulge, depth = 1, detail = 0, gloss = 0, shine = 26 }: Relief) {
  const n = w * h;
  const alpha = new Float32Array(n);
  for (let i = 0; i < n; i++) alpha[i] = data[i * 4 + 3] / 255;
  const height = new Float32Array(n);
  // A broad swell for the body and a narrow one that rounds the rim.
  for (const [radius, lift] of [[bulge, 1.5], [bulge / 3.5, 0.9]]) {
    const soft = blur(alpha, w, h, radius, 2);
    for (let i = 0; i < n; i++) height[i] += Math.sqrt(Math.max(0, (soft[i] - 0.22) / 0.78)) * radius * lift;
  }
  if (detail) {
    const tone = new Float32Array(n);
    for (let i = 0; i < n; i++) tone[i] = ((data[i * 4] * 0.3 + data[i * 4 + 1] * 0.59 + data[i * 4 + 2] * 0.11) / 255) * alpha[i];
    const soft = blur(tone, w, h, 1, 1);
    for (let i = 0; i < n; i++) height[i] += soft[i] * detail * 4;
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!alpha[i]) continue;
      let nx = (height[x ? i - 1 : i] - height[x < w - 1 ? i + 1 : i]) * 0.5 * depth;
      let ny = (height[y ? i - w : i] - height[y < h - 1 ? i + w : i]) * 0.5 * depth;
      const nz = 1 / Math.sqrt(nx * nx + ny * ny + 1);
      nx *= nz;
      ny *= nz;
      const lit = 0.46 + 0.9 * Math.max(0, nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]);
      let glint = 0;
      if (gloss) {
        const facing = nx * HALF[0] + ny * HALF[1] + nz * HALF[2];
        if (facing > 0.6) glint = gloss * facing ** shine;
      }
      // Water light thrown up on to the underside.
      const bounce = ny > 0 ? (1 - nz) * ny * 0.3 : 0;
      const p = i * 4;
      const up = Math.max(0, lit - 1);
      const down = Math.min(256, (lit * 256) | 0);
      for (let k = 0; k < 3; k++) {
        const c = data[p + k];
        data[p + k] = c * FALL[k][down] + c * up * 0.75 + (255 - c) * up * 0.4 + (SUN[k] - c * 0.4) * glint + DEEP[k] * bounce;
      }
    }
  }
}

/** A canvas to paint on, on the page or in a worker. */
export const sheet = (width: number, height: number) =>
  typeof document === 'undefined'
    ? (new OffscreenCanvas(width, height) as unknown as HTMLCanvasElement)
    : Object.assign(document.createElement('canvas'), { width, height });

export type Box = readonly [x: number, y: number, width: number, height: number];

/**
 * Paints one part of a drawing as a raised surface. It is painted on a layer of its own,
 * lit, and laid down with a shadow on whatever is already there. `shadow` is how far the
 * part stands off, in the drawing's own units.
 */
export function solid(c: Ctx, [x, y, w, h]: Box, options: Relief & { shadow?: number; opacity?: number }, draw: (c: Ctx) => void) {
  const m = c.getTransform();
  const unit = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
  const corners = [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map(([px, py]) => [m.a * px + m.c * py + m.e, m.b * px + m.d * py + m.f]);
  const left = Math.max(0, Math.floor(Math.min(...corners.map((p) => p[0]))) - 1);
  const top = Math.max(0, Math.floor(Math.min(...corners.map((p) => p[1]))) - 1);
  const width = Math.min(c.canvas.width, Math.ceil(Math.max(...corners.map((p) => p[0]))) + 1) - left;
  const height = Math.min(c.canvas.height, Math.ceil(Math.max(...corners.map((p) => p[1]))) + 1) - top;
  if (width < 1 || height < 1) return;
  const layer = sheet(width, height);
  const l = layer.getContext('2d', { willReadFrequently: true }) as Ctx;
  l.setTransform(m.a, m.b, m.c, m.d, m.e - left, m.f - top);
  l.lineCap = 'round';
  l.lineJoin = 'round';
  draw(l);
  const image = l.getImageData(0, 0, width, height);
  relief(image.data, width, height, { ...options, bulge: options.bulge * unit });
  l.putImageData(image, 0, 0);
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha *= options.opacity ?? 1;
  if (options.shadow) {
    // Only on what is already painted: a shadow does not fall on open water.
    c.save();
    c.globalCompositeOperation = 'source-atop';
    c.shadowColor = 'rgba(4,10,30,0.6)';
    c.shadowBlur = options.shadow * 1.6 * unit;
    c.shadowOffsetX = options.shadow * 0.3 * unit;
    c.shadowOffsetY = options.shadow * unit;
    c.drawImage(layer, left, top);
    c.restore();
  }
  c.drawImage(layer, left, top);
  c.restore();
}

/** Where something rests on the bed: a soft dark pool. */
export function pool(c: Ctx, x: number, y: number, rx: number, ry: number, strength = 0.5) {
  c.save();
  c.translate(x, y);
  c.scale(1, ry / rx);
  const g = c.createRadialGradient(0, 0, rx * 0.2, 0, 0, rx);
  g.addColorStop(0, `rgba(8,24,40,${strength})`);
  g.addColorStop(1, 'rgba(8,24,40,0)');
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, 0, rx, 0, Math.PI * 2);
  c.fill();
  c.restore();
}
