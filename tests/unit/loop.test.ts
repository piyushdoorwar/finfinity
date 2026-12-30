import { describe, expect, it } from 'vitest';
import { createGame } from '../../src/game/rules/game';
import { createLoop } from '../../src/game/rules/loop';

describe('loop', () => {
  it('C3 does not count paused time', () => {
    const game = createGame(1);
    const loop = createLoop(game);
    loop.advance(100);
    const before = game.timeLeft;
    loop.paused = true;
    loop.advance(5000);
    expect(game.timeLeft).toBe(before);
    loop.paused = false;
    loop.advance(100);
    expect(game.timeLeft).toBeCloseTo(before - 0.1, 1);
  });

  it('runs the same steps at any frame rate and caps a long stall', () => {
    const a = createGame(5);
    const b = createGame(5);
    const slow = createLoop(a);
    const fast = createLoop(b);
    for (let i = 0; i < 30; i++) slow.advance(1000 / 30);
    for (let i = 0; i < 144; i++) fast.advance(1000 / 144);
    expect(Math.abs(a.timeLeft - b.timeLeft)).toBeLessThanOrEqual(1 / 60 + 1e-9);
    const c = createGame(5);
    createLoop(c).advance(10_000);
    expect(c.timeLeft).toBeGreaterThan(59.7);
  });
});
