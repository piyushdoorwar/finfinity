import { DURATION, FISH, LINE, ORIGIN, QUOTA, SPAWN_BAND, STEP, WATER_Y, WORLD } from './config';
import type { Fish, FishKind, Game } from './types';

/** Seeded generator (mulberry32) whose state lives in the game, so runs replay exactly. */
function random(game: Game): number {
  game.seed = (game.seed + 0x6d2b79f5) | 0;
  let t = Math.imul(game.seed ^ (game.seed >>> 15), 1 | game.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function spawn(game: Game, kind: FishKind, fromSide: boolean): Fish {
  const { radius, speed } = FISH[kind];
  const span = WORLD.width - 2 * radius;
  const y = SPAWN_BAND.top + random(game) * (SPAWN_BAND.bottom - SPAWN_BAND.top);
  const direction = random(game) < 0.5 ? 1 : -1;
  const x = fromSide ? (direction > 0 ? radius : radius + span) : radius + random(game) * span;
  return { id: game.nextId++, kind, x, y, vx: direction * speed };
}

export function createGame(seed: number, duration = DURATION): Game {
  const durationTicks = Math.round(duration / STEP);
  const game: Game = {
    status: 'playing',
    tick: 0,
    durationTicks,
    timeLeft: durationTicks * STEP,
    score: 0,
    casts: 0,
    hits: 0,
    aim: Math.PI / 2,
    line: { phase: 'ready', ...ORIGIN, caught: null },
    fish: [],
    seed,
    nextId: 1,
  };
  for (const kind of ['small', 'large'] as const) {
    for (let i = 0; i < FISH[kind].count; i++) game.fish.push(spawn(game, kind, false));
  }
  return game;
}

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
  game.line = { phase: 'casting', ...ORIGIN, caught: null };
  game.casts++;
  return true;
}

/** Distance along the segment a→b at which it first enters the circle, or null. */
function entry(ax: number, ay: number, bx: number, by: number, fish: Fish): number | null {
  const length = Math.hypot(bx - ax, by - ay);
  if (length === 0) return null;
  const ux = (bx - ax) / length;
  const uy = (by - ay) / length;
  const along = (fish.x - ax) * ux + (fish.y - ay) * uy;
  const offSq = (fish.x - ax) ** 2 + (fish.y - ay) ** 2 - along ** 2;
  const radius = FISH[fish.kind].radius;
  if (offSq > radius ** 2) return null;
  const half = Math.sqrt(radius ** 2 - offSq);
  if (along + half < 0 || along - half > length) return null;
  return Math.max(0, along - half);
}

function moveFish(game: Game): void {
  for (const fish of game.fish) {
    const { radius } = FISH[fish.kind];
    fish.x += fish.vx * STEP;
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

  let first: { fish: Fish; at: number } | null = null;
  for (const fish of game.fish) {
    if (y < WATER_Y) break;
    const at = entry(line.x, line.y, x, y, fish);
    if (at !== null && (!first || at < first.at)) first = { fish, at };
  }

  if (first) {
    line.x = ORIGIN.x + dx * (out + first.at);
    line.y = ORIGIN.y + dy * (out + first.at);
    line.caught = first.fish;
    line.phase = 'returning';
    game.fish = game.fish.filter((f) => f !== first.fish);
    game.hits++;
    return;
  }
  line.x = x;
  line.y = y;
  if (next >= limit) line.phase = 'returning';
}

function retrieve(game: Game): void {
  const { line } = game;
  const speed = line.caught ? FISH[line.caught.kind].returnSpeed : LINE.emptyReturnSpeed;
  const dx = ORIGIN.x - line.x;
  const dy = ORIGIN.y - line.y;
  const left = Math.hypot(dx, dy);
  const travel = speed * STEP;
  if (left > travel) {
    line.x += (dx / left) * travel;
    line.y += (dy / left) * travel;
    return;
  }
  if (line.caught) {
    game.score += FISH[line.caught.kind].value;
    game.fish.push(spawn(game, line.caught.kind, true));
  }
  game.line = { phase: 'ready', ...ORIGIN, caught: null };
}

export function step(game: Game): void {
  if (game.status !== 'playing') return;
  game.tick++;
  game.timeLeft = Math.max(0, (game.durationTicks - game.tick) * STEP);
  // Time is checked first: a catch that has not landed by 0 s does not count.
  if (game.tick >= game.durationTicks) {
    game.status = game.score >= QUOTA ? 'cleared' : 'failed';
    return;
  }
  moveFish(game);
  if (game.line.phase === 'casting') extend(game);
  else if (game.line.phase === 'returning') retrieve(game);
}
