export type FishKind = 'small' | 'reef' | 'large' | 'angel' | 'pearl' | 'turtle' | 'boot';
export type Status = 'playing' | 'cleared' | 'failed';
export type Phase = 'ready' | 'casting' | 'returning' | 'tangled';

export type PowerUp = 'twin' | 'bighook' | 'time' | 'slow';

export interface Fish {
  id: number;
  kind: FishKind;
  x: number;
  y: number;
  vx: number;
  /** Depth the fish swims around. */
  homeY: number;
}

export interface Line {
  phase: Phase;
  x: number;
  y: number;
  /** What each hook holds: one slot, or two with the twin spinner. */
  caught: (Fish | null)[];
  /** How far out the first catch was made; 0 until then. */
  struck: number;
}

export interface Octopus {
  x: number;
  y: number;
  vx: number;
  homeY: number;
}

export interface Jelly {
  x: number;
  y: number;
  vx: number;
  homeY: number;
  /** Where it is in its pulse. */
  phase: number;
}

export interface Ink {
  x: number;
  y: number;
  /** Ticks left before the water clears. */
  ticks: number;
}

export interface Game {
  layout: 'wide' | 'tall';
  width: number;
  height: number;
  reach: number;
  /** How fast the line flies and reels, against the wide lake. */
  pace: number;
  octopus: Octopus | null;
  /** Tick at which the next octopus sets out; 0 if this level has none. */
  nextOctopus: number;
  ink: Ink[];
  jellies: Jelly[];
  /** Stings so far, and whether the line now coming in carries one. */
  stings: number;
  stung: boolean;
  /** The water's sideways push, from -1 (left) to 1 (right). */
  current: number;
  /** Which way the current first runs. */
  currentStart: 1 | -1;
  /** Ticks at which landed pearls come back. */
  pearlsDue: number[];
  status: Status;
  level: number;
  powerUps: PowerUp[];
  quota: number;
  tick: number;
  durationTicks: number;
  timeLeft: number;
  score: number;
  casts: number;
  hits: number;
  /** Catches landed in a row. */
  streak: number;
  /** Casts that caught nothing; each took time off the clock. */
  misses: number;
  /** Ticks left before a stung line can be cast again. */
  tangle: number;
  /** Radians from the positive x axis; y points down. */
  aim: number;
  line: Line;
  fish: Fish[];
  seed: number;
  nextId: number;
}
