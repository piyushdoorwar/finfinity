import { describe, expect, it } from 'vitest';
import { layoutFor, toWorld } from '../../src/game/view/viewport';

describe('viewport', () => {
  it('K1 keeps the play area whole and centred in a wide or a tall window', () => {
    for (const [w, h] of [[800, 600], [1920, 800], [400, 900]]) {
      expect(toWorld(w, h, w / 2, h / 2)).toEqual({ x: 400, y: 300 });
    }
    expect(toWorld(1600, 600, 400, 0)).toEqual({ x: 0, y: 0 });
    expect(toWorld(800, 1200, 800, 900)).toEqual({ x: 800, y: 600 });
  });

  it('U2 gives a tall window the tall lake, filling its width', () => {
    expect([layoutFor(412, 839), layoutFor(1280, 720)]).toEqual(['tall', 'wide']);
    expect(toWorld(440, 900, 0, 900, { width: 440, height: 900 })).toEqual({ x: 0, y: 900 });
  });
});
