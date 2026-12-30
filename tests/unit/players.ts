/** Stand-in players for checking balance. */
import { FISH, LINE, ORIGIN } from '../../src/game/rules/config';
import { cast, createGame, payout, step } from '../../src/game/rules/game';
import type { Fish, Game } from '../../src/game/rules/types';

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
  const where = (fish: Fish, t: number) => {
    const edge = FISH[fish.kind].radius;
    const span = 800 - 2 * edge;
    const travelled = (((fish.x - edge + fish.vx * t) % (2 * span)) + 2 * span) % (2 * span);
    return { x: edge + (travelled > span ? 2 * span - travelled : travelled), y: fish.y };
  };
  return (game) => {
    if (game.line.phase !== 'ready') return void (wait = 0);
    if (wait === 0) wait = 30 + Math.round(r() * 20); // half a second or more to choose
    if (--wait > 0) return;
    let best: { angle: number; rate: number } | null = null;
    for (const fish of game.fish) {
      if (fish.kind === 'boot') continue;
      let at = { x: fish.x, y: fish.y };
      for (let i = 0; i < 4; i++) at = where(fish, Math.hypot(at.x - ORIGIN.x, at.y - ORIGIN.y) / LINE.castSpeed);
      const far = Math.hypot(at.x - ORIGIN.x, at.y - ORIGIN.y);
      if (far > LINE.reach) continue;
      const rate = payout(fish.kind, game.streak) / (0.7 + far / LINE.castSpeed + far / FISH[fish.kind].returnSpeed);
      if (!best || rate > best.rate) best = { angle: Math.atan2(at.y - ORIGIN.y, at.x - ORIGIN.x), rate };
    }
    if (!best) return;
    game.aim = best.angle + gauss(r) * 0.035; // about two degrees of error
    cast(game);
  };
};

export function clearRate(level: number, make: (seed: number) => Player, rounds = 200) {
  let cleared = 0;
  const scores: number[] = [];
  for (let seed = 1; seed <= rounds; seed++) {
    const game = createGame(seed, 60, level);
    const player = make(seed * 7919);
    while (game.status === 'playing') {
      player(game);
      step(game);
    }
    if (game.status === 'cleared') cleared++;
    scores.push(game.score);
  }
  scores.sort((a, b) => a - b);
  return { rate: cleared / rounds, median: scores[rounds >> 1], p20: scores[Math.floor(rounds * 0.2)], p98: scores[Math.floor(rounds * 0.98)] };
}
