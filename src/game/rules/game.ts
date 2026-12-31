import { BIG_HOOK_REACH, CURRENT, DURATION, EXTRA_SECONDS, FISH, INK, JELLY, LAYOUTS, LINE, MISS_SECONDS, OCTOPUS, ORIGIN, PEARL_SECONDS, SPAWN_BAND, SLOW_WATER, STEP, STREAK, TWIN, WATER_Y, type Layout } from './config';
import { LEVELS } from './levels';
import type { Fish, FishKind, Game, Line, PowerUp } from './types';

/** Where the line starts: the rod at the boat, in the middle of the lake. */
export const originOf = (game: { width: number }) => ({ x: game.width / 2, y: ORIGIN.y });

/** An empty line at the boat, with a slot for each hook. */
const idle = (phase: Line['phase'], game: { width: number; powerUps: PowerUp[] }): Line => ({
  phase,
  ...originOf(game),
  struck: 0,
  caught: game.powerUps.includes('twin') ? [null, null] : [null],
});

/** Where the hooks are: the end of the line; two circle it on the way out and hang level on the way back. */
export function hookPoints(game: Game, x = game.line.x, y = game.line.y, tick = game.tick) {
  if (game.line.caught.length === 1) return [{ x, y }];
  if (game.line.phase === 'returning') return [{ x: x - TWIN.apart, y }, { x: x + TWIN.apart, y }];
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
  const span = game.width - 2 * radius;
  const bottom = game.height - SPAWN_BAND.clearOfBed;
  const deep = bottom - random(game) * 30;
  const band = SPAWN_BAND.top + dip + random(game) * (bottom - SPAWN_BAND.top - 2 * dip);
  const y = kind === 'pearl' ? deep : band;
  const direction = random(game) < 0.5 ? 1 : -1;
  let x = fromSide ? (direction > 0 ? radius : radius + span) : radius + random(game) * span;
  // Pearls rest where a cast can reach them.
  if (kind === 'pearl') x = game.width * (0.22 + random(game) * 0.56);
  const pace = LEVELS[game.level].speed * (game.powerUps.includes('slow') ? SLOW_WATER : 1);
  return { id: game.nextId++, kind, x, y, homeY: y, vx: direction * speed * pace };
}

export function createGame(seed: number, duration = DURATION, level = 0, score = 0, powerUps: PowerUp[] = [], layout: Layout = 'wide'): Game {
  const durationTicks = Math.round((duration + (powerUps.includes('time') ? EXTRA_SECONDS : 0)) / STEP);
  const size = LAYOUTS[layout];
  const game: Game = {
    layout,
    ...size,
    octopus: null,
    nextOctopus: 0,
    ink: [],
    jellies: [],
    stings: 0,
    stung: false,
    current: 0,
    currentStart: 1,
    pearlsDue: [],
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
    misses: 0,
    tangle: 0,
    aim: Math.PI / 2,
    line: idle('ready', { width: size.width, powerUps }),
    fish: [],
    seed,
    nextId: 1,
  };
  for (const [kind, count] of Object.entries(LEVELS[level].fish) as [FishKind, number][]) {
    for (let i = 0; i < count; i++) game.fish.push(spawn(game, kind, false));
  }
  if (level >= OCTOPUS.fromLevel) game.nextOctopus = tickWithin(game, OCTOPUS.first);
  const jellies = level >= JELLY.twoFromLevel ? 2 : level >= JELLY.fromLevel ? 1 : 0;
  for (let i = 0; i < jellies; i++) {
    const homeY = SPAWN_BAND.top + 60 + random(game) * (game.height - SPAWN_BAND.top - 220);
    const x = game.width * (i ? 0.72 : 0.24) + (random(game) - 0.5) * 60;
    game.jellies.push({ x, y: homeY, homeY, vx: (random(game) < 0.5 ? 1 : -1) * JELLY.speed, phase: random(game) * 6 });
  }
  if (CURRENT.bend[level]) {
    game.currentStart = random(game) < 0.5 ? 1 : -1;
    game.current = currentAt(game);
  }
  return game;
}

/** W1: swings smoothly from one side to the other, holding at full strength between turns. */
function currentAt(game: Game): number {
  if (!CURRENT.bend[game.level]) return 0;
  // Starts part of the way in, so there is a push from the first cast.
  const swing = Math.sin(((game.tick * STEP + 2) / CURRENT.period) * Math.PI * 2);
  return game.currentStart * Math.max(-1, Math.min(1, swing * 1.6));
}

/** How far sideways the current carries a flying hook at this depth: little near the top, more below. */
export function drift(game: Game, y: number): number {
  const depth = Math.max(0, y - WATER_Y) / (game.height - WATER_Y);
  return game.current * CURRENT.bend[game.level] * depth * depth;
}

/** A tick so many seconds from now, within the given range. */
function tickWithin(game: Game, [from, to]: number[]) {
  return game.tick + Math.round((from + random(game) * (to - from)) / STEP);
}

export const inked = (game: Game, at: { x: number; y: number }) =>
  game.ink.some((cloud) => Math.hypot(at.x - cloud.x, at.y - cloud.y) < INK.radius);

/** What the next catch of this kind would pay, with the streak bonus. */
export const payout = (kind: FishKind, streak: number) =>
  Math.round(FISH[kind].value * Math.min(STREAK.max, 1 + STREAK.bonus * streak));

const clampAim = (angle: number) => Math.min(Math.PI - LINE.minAngle, Math.max(LINE.minAngle, angle));

export function aimAt(game: Game, x: number, y: number): boolean {
  const origin = originOf(game);
  if (y <= origin.y) return false;
  game.aim = clampAim(Math.atan2(y - origin.y, x - origin.x));
  return true;
}

export function nudgeAim(game: Game, delta: number): void {
  game.aim = clampAim(game.aim + delta);
}

export function cast(game: Game): boolean {
  if (game.status !== 'playing' || game.line.phase !== 'ready') return false;
  game.line = idle('casting', game);
  game.casts++;
  return true;
}

/** Distance along the segment a→b at which it first enters the circle, or null. */
function entry(ax: number, ay: number, bx: number, by: number, target: { x: number; y: number }, radius: number): number | null {
  const length = Math.hypot(bx - ax, by - ay);
  if (length === 0) return null;
  const ux = (bx - ax) / length;
  const uy = (by - ay) / length;
  const along = (target.x - ax) * ux + (target.y - ay) * uy;
  const offSq = (target.x - ax) ** 2 + (target.y - ay) ** 2 - along ** 2;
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
    } else if (fish.x > game.width - radius) {
      fish.x = game.width - radius;
      fish.vx = -Math.abs(fish.vx);
    }
  }
}

/** O1: it sets out from one side, crosses, and another follows later. */
function moveOctopus(game: Game): void {
  const { octopus } = game;
  if (!octopus) {
    if (!game.nextOctopus || game.tick < game.nextOctopus) return;
    const right = random(game) < 0.5;
    const homeY = SPAWN_BAND.top + 50 + random(game) * (game.height - SPAWN_BAND.top - 190);
    game.octopus = { x: right ? -OCTOPUS.radius : game.width + OCTOPUS.radius, y: homeY, homeY, vx: right ? OCTOPUS.speed : -OCTOPUS.speed };
    return;
  }
  octopus.x += octopus.vx * STEP;
  octopus.y = octopus.homeY + 30 * Math.sin(game.tick * STEP * 2.2);
  if (octopus.x < -OCTOPUS.radius - 1 || octopus.x > game.width + OCTOPUS.radius + 1) dismiss(game);
}

function moveJellies(game: Game): void {
  for (const jelly of game.jellies) {
    jelly.x += jelly.vx * STEP;
    jelly.y = jelly.homeY + JELLY.pulse * Math.sin(game.tick * STEP * 1.1 + jelly.phase);
    if (jelly.x < JELLY.radius) jelly.vx = Math.abs(jelly.vx);
    if (jelly.x > game.width - JELLY.radius) jelly.vx = -Math.abs(jelly.vx);
  }
}

function dismiss(game: Game): void {
  game.octopus = null;
  game.nextOctopus = tickWithin(game, OCTOPUS.again);
}

function extend(game: Game): void {
  const { line } = game;
  const dx = Math.cos(game.aim);
  const dy = Math.sin(game.aim);
  const origin = originOf(game);
  // Depth is not moved by the current, so it gives the distance flown.
  const out = (line.y - origin.y) / dy;
  // Furthest the hook may go: full reach, a side wall or the seabed.
  let limit = game.reach;
  if (dx > 0) limit = Math.min(limit, (game.width - origin.x) / dx);
  if (dx < 0) limit = Math.min(limit, -origin.x / dx);
  limit = Math.min(limit, (game.height - origin.y) / dy);
  const next = Math.min(limit, out + LINE.castSpeed * game.pace * STEP);
  const y = origin.y + dy * next;
  const x = origin.x + dx * next + drift(game, y);

  const reach = (game.powerUps.includes('bighook') ? BIG_HOOK_REACH : 0) + (line.caught.length > 1 ? TWIN.reach : 0);
  // J2: a sting ends the cast. What another hook already holds still comes home.
  const stung = game.jellies.find((jelly) =>
    hookPoints(game, x, y).some((to, hook) => entry(hookPoints(game, line.x, line.y, game.tick - 1)[hook].x, hookPoints(game, line.x, line.y, game.tick - 1)[hook].y, to.x, to.y, jelly, JELLY.radius) !== null),
  );
  if (stung) {
    game.stings++;
    game.stung = true;
    line.x = x;
    line.y = y;
    line.phase = 'returning';
    return;
  }
  const before = hookPoints(game, line.x, line.y, game.tick - 1);
  const after = hookPoints(game, x, y);
  for (let hook = 0; hook < line.caught.length; hook++) {
    if (line.caught[hook]) continue;
    const from = before[hook];
    const to = after[hook];
    if (to.y < WATER_Y) continue;
    let first: { fish: Fish; at: number } | null = null;
    for (const fish of game.fish) {
      if (inked(game, fish)) continue;
      const at = entry(from.x, from.y, to.x, to.y, fish, FISH[fish.kind].radius + reach);
      if (at !== null && (!first || at < first.at)) first = { fish, at };
    }
    // O2: touching the octopus ends the cast, whatever lies beyond it.
    const { octopus } = game;
    const touched = octopus ? entry(from.x, from.y, to.x, to.y, octopus, OCTOPUS.radius + reach) : null;
    if (octopus && touched !== null && (!first || touched < first.at)) {
      game.ink.push({ x: octopus.x, y: octopus.y, ticks: Math.round(INK.seconds / STEP) });
      dismiss(game);
      line.x = x;
      line.y = y;
      line.phase = 'returning';
      return;
    }
    if (!first) continue;
    line.caught[hook] = first.fish;
    game.fish = game.fish.filter((f) => f !== first.fish);
    game.hits++;
    line.struck ||= out + first.at;
    // A single hook stops where it struck.
    if (line.caught.length === 1) {
      const along = first.at / (Math.hypot(to.x - from.x, to.y - from.y) || 1);
      line.x = from.x + (to.x - from.x) * along;
      line.y = from.y + (to.y - from.y) * along;
      line.phase = 'returning';
      return;
    }
  }
  line.x = x;
  line.y = y;
  // The second hook gets a short stretch more, then the line comes in.
  const spent = line.struck > 0 && next >= line.struck + TWIN.follow;
  const swept = x < 0 || x > game.width;
  if (next >= limit || swept || spent || line.caught.every(Boolean)) line.phase = 'returning';
}

function retrieve(game: Game): void {
  const { line } = game;
  const held = line.caught.filter((f): f is Fish => f !== null);
  const speed = held.length ? Math.min(...held.map((f) => FISH[f.kind].returnSpeed)) : LINE.emptyReturnSpeed;
  const origin = originOf(game);
  const dx = origin.x - line.x;
  const dy = origin.y - line.y;
  const left = Math.hypot(dx, dy);
  const travel = speed * game.pace * STEP;
  if (left > travel) {
    line.x += (dx / left) * travel;
    line.y += (dy / left) * travel;
    return;
  }
  const sting = game.stung;
  game.stung = false;
  if (!held.length) game.streak = 0;
  for (const { kind } of held) {
    if (kind === 'boot') game.streak = 0;
    else {
      game.score += payout(kind, game.streak);
      game.streak++;
    }
    // O4: a pearl is not replaced at once, so it cannot be taken back to back.
    if (kind === 'pearl') game.pearlsDue.push(game.tick + Math.round(PEARL_SECONDS / STEP));
    else game.fish.push(spawn(game, kind, true));
  }
  game.line = idle(sting ? 'tangled' : 'ready', game);
  if (sting) game.tangle = Math.round(JELLY.stun / STEP);
}

/** X1: a cast that turns back with nothing on it costs time, not a wait. */
function chargeMiss(game: Game): void {
  game.misses++;
  game.durationTicks -= Math.round(MISS_SECONDS / STEP);
  game.timeLeft = Math.max(0, (game.durationTicks - game.tick) * STEP);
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
  moveOctopus(game);
  moveJellies(game);
  game.current = currentAt(game);
  for (const cloud of game.ink) cloud.ticks--;
  game.ink = game.ink.filter((cloud) => cloud.ticks > 0);
  while (game.pearlsDue.length && game.pearlsDue[0] <= game.tick) {
    game.pearlsDue.shift();
    game.fish.push(spawn(game, 'pearl', false));
  }
  const { phase } = game.line;
  if (phase === 'casting') {
    extend(game);
    if (game.line.phase !== 'casting' && !game.stung && !game.line.caught.some(Boolean)) chargeMiss(game);
  } else if (phase === 'returning') retrieve(game);
  else if (phase === 'tangled' && --game.tangle <= 0) game.line.phase = 'ready';
}
