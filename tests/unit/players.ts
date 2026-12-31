/** Stand-in players for checking balance. */
import { FISH, LINE, type Layout } from '../../src/game/rules/config';
import { cast, createGame, drift, inked, originOf, payout, step } from '../../src/game/rules/game';
import { LEVELS } from '../../src/game/rules/levels';
import type { Fish, Game, PowerUp } from '../../src/game/rules/types';

function chance(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(r())) * Math.cos(2 * Math.PI * r());

export type Player = (game: Game) => void;

/** Casts anywhere the moment the line is free. */
export const careless = (seed: number): Player => {
  const r = chance(seed);
  return (game) => {
    if (game.line.phase !== 'ready') return;
    game.aim = 0.2 + r() * (Math.PI - 0.4);
    cast(game);
  };
};

/** Picks the best catch per second, leads it, thinks for a moment and aims imperfectly. */
export const careful = (seed: number): Player => {
  const r = chance(seed);
  let wait = 0;
  let width = 800;
  const where = (fish: Fish, t: number) => {
    const edge = FISH[fish.kind].radius;
    const span = width - 2 * edge;
    const travelled = (((fish.x - edge + fish.vx * t) % (2 * span)) + 2 * span) % (2 * span);
    return { x: edge + (travelled > span ? 2 * span - travelled : travelled), y: fish.y };
  };
  return (game) => {
    if (game.line.phase !== 'ready') return void (wait = 0);
    if (wait === 0) wait = 30 + Math.round(r() * 20); // half a second or more to choose
    if (--wait > 0) return;
    let best: { angle: number; rate: number } | null = null;
    width = game.width;
    const origin = originOf(game);
    for (const fish of game.fish) {
      if (fish.kind === 'boot' || inked(game, fish)) continue;
      let at = { x: fish.x, y: fish.y };
      for (let i = 0; i < 4; i++) at = where(fish, Math.hypot(at.x - origin.x, at.y - origin.y) / (LINE.castSpeed * game.pace));
      // Aims upstream by as much as the current will carry the hook.
      const aimX = at.x - drift(game, at.y);
      const far = Math.hypot(aimX - origin.x, at.y - origin.y);
      if (far > game.reach) continue;
      const angle = Math.atan2(at.y - origin.y, aimX - origin.x);
      // Waits rather than cast through the octopus or a jellyfish.
      const inWay = (thing: { x: number; y: number; vx: number }, width: number) => {
        const t = Math.hypot(thing.x - origin.x, thing.y - origin.y) / (LINE.castSpeed * game.pace);
        const ox = thing.x + thing.vx * t - drift(game, thing.y) - origin.x;
        const oy = thing.y - origin.y;
        const along = ox * Math.cos(angle) + oy * Math.sin(angle);
        return along > 0 && along < far && Math.abs(ox * Math.sin(angle) - oy * Math.cos(angle)) < width;
      };
      if ((game.octopus && inWay(game.octopus, 45)) || game.jellies.some((jelly) => inWay(jelly, 34))) continue;
      const rate = payout(fish.kind, game.streak) / (0.7 + (far / LINE.castSpeed + far / FISH[fish.kind].returnSpeed) / game.pace);
      if (!best || rate > best.rate) best = { angle, rate };
    }
    if (!best) return;
    game.aim = best.angle + gauss(r) * 0.035; // about two degrees of error
    cast(game);
  };
};

/** A person still learning: aims at whatever is nearest, leads it only half way and wobbles. */
export const casual = (seed: number): Player => {
  const r = chance(seed);
  let wait = 0;
  return (game) => {
    if (game.line.phase !== 'ready') return void (wait = 0);
    if (wait === 0) wait = 35 + Math.round(r() * 30);
    if (--wait > 0) return;
    const origin = originOf(game);
    const far = (f: Fish) => Math.hypot(f.x - origin.x, f.y - origin.y);
    const fish = game.fish.filter((f) => f.kind !== 'boot' && !inked(game, f) && far(f) < game.reach).sort((a, b) => far(a) - far(b))[Math.floor(r() * 3)];
    if (!fish) return;
    const x = fish.x + (fish.vx * far(fish)) / (LINE.castSpeed * game.pace) / 2;
    game.aim = Math.atan2(fish.y - origin.y, x - drift(game, fish.y) / 2 - origin.x) + gauss(r) * 0.05;
    cast(game);
  };
};

export function playLevel(seed: number, level: number, make: (seed: number) => Player, score = 0, powerUps: PowerUp[] = [], layout: Layout = 'wide') {
  const game = createGame(seed, 60, level, score, powerUps, layout);
  const player = make(seed * 7919);
  while (game.status === 'playing') {
    player(game);
    step(game);
  }
  return game;
}

/** Plays whole runs without buying anything; returns the share that got past each level. */
export function runs(make: (seed: number) => Player, count = 200, layout: Layout = 'wide', levels = LEVELS.length) {
  const passed: number[] = Array(levels).fill(0);
  for (let seed = 1; seed <= count; seed++) {
    let score = 0;
    for (let level = 0; level < levels; level++) {
      const game = playLevel(seed * 31 + level, level, make, score, [], layout);
      if (game.status !== 'cleared') break;
      score = game.score;
      passed[level]++;
    }
  }
  return passed.map((n) => n / count);
}

/** Average points one level earns. */
export function earnings(level: number, make: (seed: number) => Player, powerUps: PowerUp[] = [], rounds = 200) {
  let total = 0;
  for (let seed = 1; seed <= rounds; seed++) total += playLevel(seed, level, make, 0, powerUps).score;
  return total / rounds;
}
