import { describe, expect, it } from 'vitest';
import { BIG_HOOK_REACH, FISH, LINE, SLOW_WATER, TWIN, ORIGIN, STEP, WATER_Y, WORLD } from '../../src/game/rules/config';
import { LEVELS } from '../../src/game/rules/levels';
import { aimAt, cast, createGame, drift, hookPoints, nudgeAim, payout, step } from '../../src/game/rules/game';
import type { Fish, FishKind, Game } from '../../src/game/rules/types';

const fish = (kind: FishKind, x: number, y: number, vx = 0): Fish => ({ id: 900, kind, x, y, vx, homeY: y });
const withFish = (...list: Fish[]): Game => ({ ...createGame(1), fish: list });
const run = (game: Game, seconds: number) => {
  for (let i = 0; i < Math.round(seconds / STEP); i++) step(game);
};
const runUntilReady = (game: Game) => {
  for (let i = 0; i < 2000 && game.line.phase !== 'ready'; i++) step(game);
  expect(game.line.phase).toBe('ready');
};
const castAt = (game: Game, x: number, y: number) => {
  expect(aimAt(game, x, y)).toBe(true);
  expect(cast(game)).toBe(true);
};
const stepsToReturn = (game: Game) => {
  let steps = 0;
  while (game.line.phase !== 'returning') step(game);
  while (game.line.phase === 'returning') { step(game); steps++; }
  return steps;
};

describe('fish', () => {
  it('F1 defines a small and a large kind', () => {
    expect(FISH.small).toMatchObject({ value: 25, radius: 14, speed: 70, weight: 1, returnSpeed: 300 });
    expect(FISH.large).toMatchObject({ value: 95, radius: 28, speed: 45, weight: 3, returnSpeed: 150 });
  });

  it('F2 keeps fish in the water and turns them at the edges', () => {
    const game = withFish(fish('small', WORLD.width - 20, 300, 70));
    run(game, 1);
    expect(game.fish[0].vx).toBeLessThan(0);
    const seeded = createGame(7);
    for (let i = 0; i < 1200; i++) {
      step(seeded);
      for (const f of seeded.fish) {
        const r = FISH[f.kind].radius;
        expect(f.x).toBeGreaterThanOrEqual(r);
        expect(f.x).toBeLessThanOrEqual(WORLD.width - r);
        expect(f.y - r).toBeGreaterThan(WATER_Y);
        expect(f.y + r).toBeLessThan(WORLD.height);
      }
    }
  });

  it('F3 fills the level, and replaces a landed fish from a side', () => {
    const start = createGame(3, 60, 1);
    for (const [kind, count] of Object.entries(LEVELS[1].fish)) {
      expect(start.fish.filter((f) => f.kind === kind)).toHaveLength(count);
    }
    expect(createGame(3, 60, 1).fish).toEqual(start.fish);

    const game = withFish(fish('small', 400, 300));
    castAt(game, 400, 500);
    runUntilReady(game);
    expect(game.fish).toHaveLength(1);
    const next = game.fish[0];
    expect(next.kind).toBe('small');
    expect([FISH.small.radius, WORLD.width - FISH.small.radius]).toContain(next.x);
    expect(Math.sign(next.vx)).toBe(next.x < WORLD.width / 2 ? 1 : -1);
  });
});

describe('line', () => {
  it('L1 goes ready, casting, returning, ready, with one line', () => {
    const game = withFish();
    expect(game.line.phase).toBe('ready');
    castAt(game, 400, 500);
    expect(game.line.phase).toBe('casting');
    expect(cast(game)).toBe(false);
    while (game.line.phase === 'casting') step(game);
    expect(game.line.phase).toBe('returning');
    expect(cast(game)).toBe(false);
    runUntilReady(game);
    expect(game.casts).toBe(1);
  });

  it('L2 aims only below the boat and clamps flat angles', () => {
    const game = withFish();
    expect(aimAt(game, 500, ORIGIN.y - 1)).toBe(false);
    expect(aimAt(game, 800, ORIGIN.y + 1)).toBe(true);
    expect(game.aim).toBeCloseTo(LINE.minAngle);
    expect(aimAt(game, 0, ORIGIN.y + 1)).toBe(true);
    expect(game.aim).toBeCloseTo(Math.PI - LINE.minAngle);
    nudgeAim(game, 10);
    expect(game.aim).toBeCloseTo(Math.PI - LINE.minAngle);
    nudgeAim(game, -10);
    expect(game.aim).toBeCloseTo(LINE.minAngle);
  });

  it('L3 moves the hook in a straight line at 600 units a second', () => {
    const game = withFish();
    castAt(game, 600, 295);
    run(game, 0.5);
    const dx = game.line.x - ORIGIN.x;
    const dy = game.line.y - ORIGIN.y;
    expect(Math.hypot(dx, dy)).toBeCloseTo(300);
    expect(Math.atan2(dy, dx)).toBeCloseTo(Math.PI / 4);
  });

  it('L4 catches the first fish touched and never tunnels', () => {
    const near = { ...fish('small', 400, 250), id: 1 };
    const far = { ...fish('large', 400, 400), id: 2 };
    const game = withFish(far, near);
    castAt(game, 400, 500);
    while (game.line.phase === 'casting') step(game);
    expect(game.line.caught[0]?.id).toBe(1);
    expect(game.hits).toBe(1);

    // A grazing contact that falls between two step positions.
    const graze = withFish(fish('small', 400 + 13.9, ORIGIN.y + 205));
    castAt(graze, 400, 500);
    while (graze.line.phase === 'casting') step(graze);
    expect(graze.line.caught[0]).not.toBeNull();
  });

  it('L5 returns empty at full length or on leaving the water', () => {
    const long = withFish();
    castAt(long, 700, 395);
    let longest = 0;
    while (long.line.phase === 'casting') {
      step(long);
      longest = Math.max(longest, Math.hypot(long.line.x - ORIGIN.x, long.line.y - ORIGIN.y));
    }
    expect(longest).toBeCloseTo(LINE.reach);

    const deep = withFish();
    castAt(deep, 400, 500);
    while (deep.line.phase === 'casting') step(deep);
    expect(deep.line.y).toBeCloseTo(WORLD.height);
    expect(deep.line.caught[0]).toBeNull();
  });

  it('L6 returns faster when empty than with a small fish, and slowest with a large one', () => {
    const at = (list: Fish[]) => {
      const game = withFish(...list);
      castAt(game, 400, 500);
      return stepsToReturn(game);
    };
    const empty = at([]);
    const small = at([fish('small', 400, 300)]);
    const large = at([fish('large', 400, 300)]);
    expect(empty).toBeLessThan(small);
    expect(small).toBeLessThan(large);
    // Contact is about 191 units out for a small fish and 177 for a large one.
    expect(small * STEP).toBeCloseTo(191 / 300, 1);
    expect(large * STEP).toBeCloseTo(177 / 150, 1);
  });
});

describe('score and timer', () => {
  it('S1 scores once, and only when the catch reaches the boat', () => {
    const game = withFish(fish('large', 400, 300));
    castAt(game, 400, 500);
    while (game.line.phase !== 'returning') step(game);
    expect(game.score).toBe(0);
    runUntilReady(game);
    run(game, 2);
    expect(game.score).toBe(95);
  });

  it('S2 lasts 60 seconds with the level quota', () => {
    const game = createGame(1);
    expect(game.timeLeft).toBe(60);
    expect(game.quota).toBe(LEVELS[0].quota);
    expect(createGame(1, 60, 2).quota).toBe(LEVELS[2].quota);
    run(game, 59.9);
    expect(game.status).toBe('playing');
    run(game, 0.1);
    expect(game.status).toBe('failed');
    expect(game.timeLeft).toBe(0);
  });

  it('S3 clears at quota, and ignores a fish still on the line', () => {
    const cleared = createGame(1, 1);
    cleared.score = cleared.quota;
    run(cleared, 1);
    expect(cleared.status).toBe('cleared');

    const late = { ...createGame(1, 1), fish: [fish('large', 400, 500)] };
    castAt(late, 400, 550);
    run(late, 1.2);
    expect(late.line.caught[0]).not.toBeNull();
    expect(late.score).toBe(0);
    expect(late.status).toBe('failed');
    expect(cast(late)).toBe(false);
  });

  it('S4 records casts and hits', () => {
    const game = withFish(fish('small', 400, 300));
    castAt(game, 400, 500);
    runUntilReady(game);
    game.fish = [];
    castAt(game, 400, 500);
    runUntilReady(game);
    expect([game.casts, game.hits]).toEqual([2, 1]);
  });
});

describe('rules that reward aim', () => {
  it('X1 takes 2 seconds for a miss, once, and lets the next cast go at once', () => {
    const game = withFish();
    castAt(game, 400, 500);
    while (game.line.phase === 'casting') step(game);
    expect(game.misses).toBe(1);
    expect(game.timeLeft).toBeCloseTo(60 - game.tick * STEP - 2);
    while (game.line.phase === 'returning') step(game);
    expect(game.timeLeft).toBeCloseTo(60 - game.tick * STEP - 2);
    expect(cast(game)).toBe(true);
  });

  it('X1 takes nothing for a catch', () => {
    const game = withFish(fish('small', 400, 300));
    castAt(game, 400, 500);
    runUntilReady(game);
    expect([game.misses, game.durationTicks]).toEqual([0, 3600]);
  });

  it('X1 ends the round when a miss uses up the clock', () => {
    const game: Game = { ...createGame(1, 2), fish: [] };
    castAt(game, 400, 500);
    run(game, 1);
    expect([game.status, game.timeLeft]).toEqual(['failed', 0]);
  });

  it('R2 pays more for catches in a row, and resets on a miss or junk', () => {
    expect([0, 1, 2, 4, 9].map((streak) => payout('small', streak))).toEqual([25, 31, 38, 50, 50]);
    const land = (game: Game, kind: FishKind) => {
      game.fish = [fish(kind, 400, 300)];
      castAt(game, 400, 500);
      runUntilReady(game);
    };
    const game = withFish();
    land(game, 'small');
    land(game, 'small');
    expect([game.score, game.streak]).toEqual([56, 2]);
    land(game, 'boot');
    expect([game.score, game.streak]).toEqual([56, 0]);
    land(game, 'small');
    game.fish = [];
    castAt(game, 400, 500);
    runUntilReady(game);
    expect(game.streak).toBe(0);
  });

  it('R3 has a diving reef fish, a still pearl and a worthless boot', () => {
    expect([FISH.reef.value, FISH.pearl.value, FISH.boot.value]).toEqual([45, 150, 0]);
    const game = createGame(4, 60, 3);
    const depth = (kind: FishKind) => game.fish.find((f) => f.kind === kind)!;
    const before = { reef: depth('reef').y, pearl: { ...depth('pearl') } };
    run(game, 1);
    expect(depth('reef').y).not.toBeCloseTo(before.reef);
    expect(depth('pearl')).toEqual(before.pearl);
  });
});

describe('power-ups', () => {
  const twin = (...list: Fish[]): Game => ({ ...createGame(1, 60, 1, 0, ['twin']), fish: list });

  it('G2 starts a level with the score carried into it', () => {
    const game = createGame(1, 60, 1, 600);
    expect([game.score, game.quota]).toEqual([600, LEVELS[1].quota]);
  });

  it('P3 circles two hooks and lands both catches, in order', () => {
    const [a, b] = hookPoints(twin(), 400, 300, 0);
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeCloseTo(2 * TWIN.radius);
    const game = twin({ ...fish('small', 400, 250), id: 1 }, { ...fish('large', 400, 320), id: 2 });
    castAt(game, 400, 500);
    while (game.line.phase === 'casting') step(game);
    expect(game.line.caught.filter(Boolean)).toHaveLength(2);
    runUntilReady(game);
    expect(game.score).toBe(payout('small', 0) + payout('large', 1));
    expect(game.fish).toHaveLength(2);
  });

  it('T1 lifts two catches side by side', () => {
    const game = twin(fish('small', 400, 250));
    castAt(game, 400, 500);
    while (game.line.phase !== 'returning') step(game);
    for (let i = 0; i < 3; i++) {
      step(game);
      const [a, b] = hookPoints(game);
      expect([a.y, b.x - a.x]).toEqual([b.y, 2 * TWIN.apart]);
    }
  });

  it('P3 comes in a short way after a lone catch', () => {
    const game = twin(fish('small', 400, 300));
    castAt(game, 400, 500);
    while (game.line.phase === 'casting') step(game);
    // Struck about 191 units out, so it turns some 70 further on, well short of the seabed.
    expect(game.line.y - ORIGIN.y).toBeGreaterThan(240);
    expect(game.line.y - ORIGIN.y).toBeLessThan(290);
    runUntilReady(game);
    expect(game.score).toBe(25);
  });

  it('P1 reaches further, lasts longer and slows the water', () => {
    const wide = FISH.small.radius + BIG_HOOK_REACH - 1;
    for (const [powerUps, caught] of [[[], false], [['bighook'], true]] as const) {
      const game = { ...createGame(1, 60, 1, 0, [...powerUps]), fish: [fish('small', 400 + wide, 300)] };
      castAt(game, 400, 500);
      while (game.line.phase === 'casting') step(game);
      expect(game.line.caught[0] !== null).toBe(caught);
    }
    expect(createGame(1, 60, 1, 0, ['time']).timeLeft).toBe(75);
    const [plain, slow] = [createGame(5, 60, 1), createGame(5, 60, 1, 0, ['slow'])];
    expect(slow.fish[0].vx).toBeCloseTo(plain.fish[0].vx * SLOW_WATER);
  });
});

describe('turtle', () => {
  it('Y1 swims from level 3, pays 60 and keeps the streak', () => {
    const count = (level: number) => createGame(1, 60, level).fish.filter((f) => f.kind === 'turtle').length;
    expect(LEVELS.map((_, level) => count(level))).toEqual([0, 0, 1, 1, 1, 1, 1, 1, 1, 1]);
    const game = withFish(fish('turtle', 400, 300));
    castAt(game, 400, 500);
    runUntilReady(game);
    expect([game.score, game.streak]).toEqual([60, 1]);
  });

  it('Y2 reels in slower than anything else', () => {
    const { turtle, ...others } = FISH;
    expect(turtle.returnSpeed).toBeLessThanOrEqual(Math.min(...Object.values(others).map((f) => f.returnSpeed)) / 2);
  });
});

describe('octopus', () => {
  const lake = (): Game => ({ ...createGame(1, 60, 4), fish: [], nextOctopus: 0 });
  const octopus = { x: 400, y: 300, homeY: 300, vx: 0 };

  it('O1 comes from level 5, and crosses at some point', () => {
    expect(createGame(1, 60, 3).nextOctopus).toBe(0);
    const game = createGame(1, 60, 4);
    expect(game.nextOctopus).toBeGreaterThan(0);
    run(game, 17);
    expect(game.octopus).not.toBeNull();
  });

  it('O2 sprays ink when hooked, and the line comes back empty', () => {
    const game = { ...lake(), octopus: { ...octopus } };
    castAt(game, 400, 500);
    while (game.line.phase === 'casting') step(game);
    expect([game.ink.length, game.octopus, game.line.caught[0], game.misses]).toEqual([1, null, null, 1]);
    runUntilReady(game);
    expect(game.score).toBe(0);
  });

  it('O3 hides what is in the ink for ten seconds', () => {
    const game = { ...lake(), ink: [{ x: 400, y: 300, ticks: Math.round(10 / STEP) }] };
    const attempt = () => {
      game.fish = [fish('small', 400, 300)];
      castAt(game, 400, 500);
      runUntilReady(game);
      return game.score;
    };
    expect(attempt()).toBe(0);
    run(game, 9);
    expect(game.ink).toHaveLength(0);
    expect(attempt()).toBe(25);
  });
});

describe('tall lake', () => {
  it('U1 is narrow and deep, with the rod in the middle and a longer line', () => {
    const game = createGame(2, 60, 1, 0, [], 'tall');
    expect([game.width, game.height, game.reach]).toEqual([440, 900, 820]);
    for (const f of game.fish) expect(f.x).toBeLessThan(440);
    game.fish = [fish('small', 220, 800)];
    castAt(game, 220, 850);
    runUntilReady(game);
    expect(game.score).toBe(25);
  });
});

describe('pearls', () => {
  it('O4 waits six seconds before a landed pearl comes back', () => {
    const game = withFish(fish('pearl', 400, 400));
    castAt(game, 400, 500);
    runUntilReady(game);
    expect(game.fish).toHaveLength(0);
    run(game, 5.9);
    expect(game.fish).toHaveLength(0);
    run(game, 0.2);
    expect(game.fish.map((f) => f.kind)).toEqual(['pearl']);
  });
});

describe('jellyfish and current', () => {
  const lake = (level: number): Game => ({ ...createGame(1, 60, level), fish: [], jellies: [], nextOctopus: 0 });
  const jelly = { x: 400, y: 300, vx: 0, homeY: 300, phase: 0 };

  it('J1 has one jellyfish from level 7 and two from level 9', () => {
    expect([5, 6, 7, 8, 9].map((level) => createGame(1, 60, level).jellies.length)).toEqual([0, 1, 1, 2, 2]);
  });

  it('J2 stings the line and holds the next cast for 3 seconds', () => {
    const game = { ...lake(6), jellies: [{ ...jelly }] };
    castAt(game, 400, 500);
    step(game);
    while (game.line.phase !== 'tangled') step(game);
    expect([game.stings, game.misses]).toEqual([1, 0]);
    run(game, 2.8);
    expect(cast(game)).toBe(false);
    run(game, 0.4);
    expect(game.line.phase).toBe('ready');
  });

  it('W1 carries the hook further the deeper it goes, and turns round', () => {
    const game = lake(7);
    expect(Math.abs(game.current)).toBeGreaterThan(0.5);
    expect(Math.abs(drift(game, 600))).toBeCloseTo(70 * Math.abs(game.current));
    expect(Math.abs(drift(game, 300))).toBeLessThan(Math.abs(drift(game, 500)) / 2);
    expect(drift(game, WATER_Y)).toBeCloseTo(0);
    const first = Math.sign(game.current);
    run(game, 12);
    expect(Math.sign(game.current)).toBe(-first);
    expect(lake(6).current).toBe(0);
  });

  it('W2 catches upstream aim, and leaves the fish alone', () => {
    const game = lake(9);
    game.fish = [fish('small', 400, 500)];
    castAt(game, 400, 500);
    runUntilReady(game);
    expect(game.score).toBe(0);
    game.fish = [fish('small', 400, 500)];
    game.tick = 0;
    castAt(game, 400 - drift(game, 500), 500);
    runUntilReady(game);
    expect(game.score).toBe(25);
  });
});
