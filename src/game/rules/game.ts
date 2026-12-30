import { BIG_HOOK_REACH, DURATION, EXTRA_SECONDS, FISH, LINE, ORIGIN, SPAWN_BAND, SLOW_WATER, STEP, STREAK, TANGLE_SECONDS, TWIN, WATER_Y, WORLD } from './config';
import { LEVELS } from './levels';
import type { Fish, FishKind, Game, Line, PowerUp } from './types';

/** An empty line at the boat, with a slot for each hook. */
const idle = (phase: Line['phase'], powerUps: PowerUp[]): Line => ({
  phase,
  ...ORIGIN,
  struck: 0,
  caught: powerUps.includes('twin') ? [null, null] : [null],
});

/** Where the hooks are: the end of the line, or two points circling it. */
export function hookPoints(game: Game, x = game.line.x, y = game.line.y, tick = game.tick) {
  if (game.line.caught.length === 1) return [{ x, y }];
  const angle = tick * STEP * TWIN.spin;
  const dx = Math.cos(angle) * TWIN.radius;
  const dy = Math.sin(angle) * TWIN.radius;
  return [{ x: x + dx, y: y + dy }, { x: x - dx, y: y - dy }];
}

/** Seeded generator (mulberry32) whose state lives in the game, so runs replay exactly. */
function random(game: Game): number {
  game.seed = (game.seed + 0x6d2b79f5) | 0;
  let t = Math.imul(game.seed ^ (game.seed >>> 15), 1 | game.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function spawn(game: Game, kind: FishKind, fromSide: boolean): Fish {
  const { radius, speed, dip } = FISH[kind];
  const span = WORLD.width - 2 * radius;
  const deep = SPAWN_BAND.bottom - random(game) * 30;
  const band = SPAWN_BAND.top + dip + random(game) * (SPAWN_BAND.bottom - SPAWN_BAND.top - 2 * dip);
  const y = kind === 'pearl' ? deep : band;
  const direction = random(game) < 0.5 ? 1 : -1;
  let x = fromSide ? (direction > 0 ? radius : radius + span) : radius + random(game) * span;
  // Pearls rest where a cast can reach them.
  if (kind === 'pearl') x = 180 + random(game) * 440;
  const pace = LEVELS[game.level].speed * (game.powerUps.includes('slow') ? SLOW_WATER : 1);
  return { id: game.nextId++, kind, x, y, homeY: y, vx: direction * speed * pace };
}

export function createGame(seed: number, duration = DURATION, level = 0, score = 0, powerUps: PowerUp[] = []): Game {
  const durationTicks = Math.round((duration + (powerUps.includes('time') ? EXTRA_SECONDS : 0)) / STEP);
  const game: Game = {
    status: 'playing',
    level,
    powerUps,
    quota: LEVELS[level].quota,
    tick: 0,
    durationTicks,
    timeLeft: durationTicks * STEP,
    score,
    casts: 0,
    hits: 0,
    streak: 0,
    tangle: 0,
    aim: Math.PI / 2,
    line: idle('ready', powerUps),
    fish: [],
    seed,
    nextId: 1,
  };
  for (const [kind, count] of Object.entries(LEVELS[level].fish) as [FishKind, number][]) {
    for (let i = 0; i < count; i++) game.fish.push(spawn(game, kind, false));
  }
  return game;
}

/** What the next catch of this kind would pay, with the streak bonus. */
export const payout = (kind: FishKind, streak: number) =>
  Math.round(FISH[kind].value * Math.min(STREAK.max, 1 + STREAK.bonus * streak));

const clampAim = (angle: number) => Math.min(Math.PI - LINE.minAngle, Math.max(LINE.minAngle, angle));

export function aimAt(game: Game, x: number, y: number): boolean {
  if (y <= ORIGIN.y) return false;
  game.aim = clampAim(Math.atan2(y - ORIGIN.y, x - ORIGIN.x));
  return true;
}

export function nudgeAim(game: Game, delta: number): void {
  game.aim = clampAim(game.aim + delta);
}

export function cast(game: Game): boolean {
  if (game.status !== 'playing' || game.line.phase !== 'ready') return false;
  game.line = idle('casting', game.powerUps);
  game.casts++;
  return true;
}

/** Distance along the segment a→b at which it first enters the circle, or null. */
function entry(ax: number, ay: number, bx: number, by: number, fish: Fish, reach: number): number | null {
  const length = Math.hypot(bx - ax, by - ay);
  if (length === 0) return null;
  const ux = (bx - ax) / length;
  const uy = (by - ay) / length;
  const along = (fish.x - ax) * ux + (fish.y - ay) * uy;
  const offSq = (fish.x - ax) ** 2 + (fish.y - ay) ** 2 - along ** 2;
  const radius = FISH[fish.kind].radius + reach;
  if (offSq > radius ** 2) return null;
  const half = Math.sqrt(radius ** 2 - offSq);
  if (along + half < 0 || along - half > length) return null;
  return Math.max(0, along - half);
}

function moveFish(game: Game): void {
  for (const fish of game.fish) {
    const { radius, dip } = FISH[fish.kind];
    fish.x += fish.vx * STEP;
    if (dip) fish.y = fish.homeY + dip * Math.sin(game.tick * STEP * 1.7 + fish.id * 2);
    if (fish.x < radius) {
      fish.x = radius;
      fish.vx = Math.abs(fish.vx);
    } else if (fish.x > WORLD.width - radius) {
      fish.x = WORLD.width - radius;
      fish.vx = -Math.abs(fish.vx);
    }
  }
}

function extend(game: Game): void {
  const { line } = game;
  const dx = Math.cos(game.aim);
  const dy = Math.sin(game.aim);
  const out = Math.hypot(line.x - ORIGIN.x, line.y - ORIGIN.y);
  // Furthest the hook may go: full reach, a side wall or the seabed.
  let limit = LINE.reach;
  if (dx > 0) limit = Math.min(limit, (WORLD.width - ORIGIN.x) / dx);
  if (dx < 0) limit = Math.min(limit, -ORIGIN.x / dx);
  limit = Math.min(limit, (WORLD.height - ORIGIN.y) / dy);
  const next = Math.min(limit, out + LINE.castSpeed * STEP);
  const x = ORIGIN.x + dx * next;
  const y = ORIGIN.y + dy * next;

  const reach = game.powerUps.includes('bighook') ? BIG_HOOK_REACH : 0;
  const before = hookPoints(game, line.x, line.y, game.tick - 1);
  const after = hookPoints(game, x, y);
  for (let hook = 0; hook < line.caught.length; hook++) {
    if (line.caught[hook]) continue;
    const from = before[hook];
    const to = after[hook];
    if (to.y < WATER_Y) continue;
    let first: { fish: Fish; at: number } | null = null;
    for (const fish of game.fish) {
      const at = entry(from.x, from.y, to.x, to.y, fish, reach);
      if (at !== null && (!first || at < first.at)) first = { fish, at };
    }
    if (!first) continue;
    line.caught[hook] = first.fish;
    game.fish = game.fish.filter((f) => f !== first.fish);
    game.hits++;
    line.struck ||= out + first.at;
    // A single hook stops where it struck.
    if (line.caught.length === 1) {
      line.x = ORIGIN.x + dx * (out + first.at);
      line.y = ORIGIN.y + dy * (out + first.at);
      line.phase = 'returning';
      return;
    }
  }
  line.x = x;
  line.y = y;
  // The second hook gets a short stretch more, then the line comes in.
  const spent = line.struck > 0 && next >= line.struck + TWIN.follow;
  if (next >= limit || spent || line.caught.every(Boolean)) line.phase = 'returning';
}

function retrieve(game: Game): void {
  const { line } = game;
  const held = line.caught.filter((f): f is Fish => f !== null);
  const speed = held.length ? Math.min(...held.map((f) => FISH[f.kind].returnSpeed)) : LINE.emptyReturnSpeed;
  const dx = ORIGIN.x - line.x;
  const dy = ORIGIN.y - line.y;
  const left = Math.hypot(dx, dy);
  const travel = speed * STEP;
  if (left > travel) {
    line.x += (dx / left) * travel;
    line.y += (dy / left) * travel;
    return;
  }
  if (!held.length) {
    game.streak = 0;
    game.tangle = Math.round(TANGLE_SECONDS / STEP);
    game.line = idle('tangled', game.powerUps);
    return;
  }
  for (const { kind } of held) {
    if (kind === 'boot') game.streak = 0;
    else {
      game.score += payout(kind, game.streak);
      game.streak++;
    }
    game.fish.push(spawn(game, kind, true));
  }
  game.line = idle('ready', game.powerUps);
}

export function step(game: Game): void {
  if (game.status !== 'playing') return;
  game.tick++;
  game.timeLeft = Math.max(0, (game.durationTicks - game.tick) * STEP);
  // Time is checked first: a catch that has not landed by 0 s does not count.
  if (game.tick >= game.durationTicks) {
    game.status = game.score >= game.quota ? 'cleared' : 'failed';
    return;
  }
  moveFish(game);
  if (game.line.phase === 'casting') extend(game);
  else if (game.line.phase === 'returning') retrieve(game);
  else if (game.line.phase === 'tangled' && --game.tangle <= 0) game.line.phase = 'ready';
}
