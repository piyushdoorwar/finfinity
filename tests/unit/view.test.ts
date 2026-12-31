import { describe, expect, it } from 'vitest';
import { createGame } from '../../src/game/rules/game';
import { bodyWave, hang, lineCurve, spring, tailRate, turnTowards } from '../../src/game/view/motion';
import { countdownBeat, detect, watch } from '../../src/game/view/events';
import { STEP, WATER_Y } from '../../src/game/rules/config';
import { aimAt, cast, step } from '../../src/game/rules/game';
import type { Game } from '../../src/game/rules/types';

describe('motion', () => {
  it('V1 waves the tail more than the head, faster for speed, hardest when hooked', () => {
    const peak = (along: number) => Math.max(...Array.from({ length: 64 }, (_, i) => Math.abs(bodyWave(along, i / 10, 10))));
    expect(peak(0)).toBeLessThan(peak(0.5));
    expect(peak(0.5)).toBeLessThan(peak(1));
    expect(peak(1)).toBeLessThanOrEqual(10);
    expect(tailRate(70, false)).toBeGreaterThan(tailRate(45, false));
    expect(tailRate(45, true)).toBeGreaterThan(tailRate(70, false));
  });

  it('V2 turns over a short moment', () => {
    let facing = 1;
    facing = turnTowards(facing, -1, 1 / 60);
    expect(facing).toBeGreaterThan(-1);
    expect(facing).toBeLessThan(1);
    for (let i = 0; i < 30; i++) facing = turnTowards(facing, -1, 1 / 60);
    expect(facing).toBe(-1);
  });

  it('V5 curves a slack line and keeps a taut one straight, ending where it should', () => {
    const from = { x: 0, y: 0 };
    const to = { x: 100, y: 0 };
    const slack = lineCurve(from, to, 20, 10);
    expect(slack[0]).toEqual(from);
    expect(slack.at(-1)).toEqual(to);
    expect(slack[5].y).toBeCloseTo(20);
    expect(lineCurve(from, to, 0, 10).every((p) => p.y === 0)).toBe(true);
  });
});

describe('hold', () => {
  it('C1 keeps the grip on the hook and the weight below it, whichever way it faces', () => {
    const hook = { x: 300, y: 200 };
    const grip = { x: 40, y: 5 };
    for (const facing of [1, -1] as const) {
      for (const sway of [0, 0.3, -0.3]) {
        const { x, y, rotation } = hang(hook, grip, facing, { x: 0, y: 1 }, sway);
        // Where the grip ends up once the drawing is flipped, turned and placed.
        const gx = grip.x * facing;
        expect(x + gx * Math.cos(rotation) - grip.y * Math.sin(rotation)).toBeCloseTo(hook.x);
        expect(y + gx * Math.sin(rotation) + grip.y * Math.cos(rotation)).toBeCloseTo(hook.y);
        expect(y).toBeGreaterThan(hook.y + 30);
        if (!sway) expect(x).toBeCloseTo(hook.x);
      }
    }
  });
});

describe('weight', () => {
  it('V12 springs past its target and settles', () => {
    const value = spring(120, 8);
    let peak = 0;
    for (let i = 0; i < 180; i++) peak = Math.max(peak, value.step(1, 1 / 60));
    expect(peak).toBeGreaterThan(1.05);
    expect(value.value).toBeCloseTo(1, 2);
    const calm = spring(120, 8);
    calm.kick(5);
    expect(calm.step(0, 1 / 60)).toBeGreaterThan(0);
  });
});

describe('events', () => {
  const play = (game: Game, seconds: number) => {
    let seen = watch(game);
    const events: string[] = [];
    for (let i = 0; i < Math.round(seconds / STEP); i++) {
      step(game);
      const result = detect(seen, game);
      events.push(...result.events.map((e) => e.type).filter((type) => type !== 'tick'));
      seen = result.seen;
    }
    return events;
  };

  it('V6 reports splashes, a hit and a landed catch once each, without touching the game', () => {
    const game = { ...createGame(1), fish: [{ id: 1, kind: 'large' as const, x: 400, y: 300, vx: 0, homeY: 300 }] };
    const seen = watch(game);
    aimAt(game, 400, 500);
    cast(game);
    const first = detect(seen, game);
    expect(first.events.map((e) => e.type)).toEqual(['cast']);
    const before = structuredClone(game);
    detect(first.seen, game);
    expect(game).toEqual(before);
    expect(play(game, 4)).toEqual(['splash', 'hit', 'splash', 'landed']);
    expect(WATER_Y).toBeGreaterThan(0);
  });

  it('V6 reports a miss, the quota and the end of the round', () => {
    const game = { ...createGame(1, 5), fish: [] };
    const start = watch(game);
    aimAt(game, 400, 500);
    cast(game);
    expect(detect(start, game).events.map((e) => e.type)).toEqual(['cast']);
    expect(play(game, 2)).toContain('miss');
    const before = watch(game);
    game.score = game.quota;
    expect(detect(before, game).events.map((e) => e.type)).toEqual(['quota']);
    expect(play(game, 2)).toEqual(['end']);
  });
});

describe('countdown', () => {
  it('S1 ticks once a second from 10, then faster', () => {
    const beats = (from: number, to: number) => countdownBeat(to) - countdownBeat(from);
    expect(countdownBeat(10.5)).toBe(0);
    expect(countdownBeat(10)).toBe(1);
    expect(beats(10, 5.01)).toBe(4);
    expect(beats(5.01, 3.01)).toBe(4);
    expect(beats(3, 0.01)).toBe(11);
  });
});
