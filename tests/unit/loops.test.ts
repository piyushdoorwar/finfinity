import { describe, expect, it } from 'vitest';
import { frameAt } from '../../src/game/view/loops';

describe('loops', () => {
  it('Z10 plays every frame once a loop and starts over', () => {
    const seen = Array.from({ length: 320 }, (_, i) => frameAt('octopus', (i / 320) * 1.9));
    expect(new Set(seen).size).toBe(32);
    expect(seen[0]).toBe(0);
    expect(frameAt('octopus', 1.9 * 3 + 0.001)).toBe(0);
  });
});
