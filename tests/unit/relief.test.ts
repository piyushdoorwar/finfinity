import { describe, expect, it } from 'vitest';
import { relief } from '../../src/game/view/relief';

/** A grey disc on nothing. */
const disc = (size: number) => {
  const data = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const inside = Math.hypot(x - size / 2 + 0.5, y - size / 2 + 0.5) < size * 0.4;
      data.set([120, 120, 120, inside ? 255 : 0], (y * size + x) * 4);
    }
  }
  return data;
};

describe('relief', () => {
  const size = 60;
  const at = (data: Uint8ClampedArray, x: number, y: number) => data[(y * size + x) * 4 + 1];

  it('Z1 lights the top, shades the underside and leaves the middle near its own colour', () => {
    const data = disc(size);
    relief(data, size, size, { bulge: 12 });
    expect(at(data, 30, 9)).toBeGreaterThan(at(data, 30, 30) + 15);
    expect(at(data, 30, 50)).toBeLessThan(at(data, 30, 30) - 15);
    expect(Math.abs(at(data, 30, 30) - 120)).toBeLessThan(20);
  });

  it('Z1 never changes the outline', () => {
    const data = disc(size);
    const before = data.filter((_, i) => i % 4 === 3);
    relief(data, size, size, { bulge: 12, gloss: 1, detail: 1 });
    expect(data.filter((_, i) => i % 4 === 3)).toEqual(before);
  });

  it('Z1 puts a glint on a glossy surface', () => {
    const [matt, wet] = [disc(size), disc(size)];
    relief(matt, size, size, { bulge: 12 });
    relief(wet, size, size, { bulge: 12, gloss: 1 });
    expect(Math.max(...wet.filter((_, i) => i % 4 === 1))).toBeGreaterThan(Math.max(...matt.filter((_, i) => i % 4 === 1)) + 30);
  });
});
