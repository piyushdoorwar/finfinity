export type FishKind = 'small' | 'reef' | 'large' | 'angel' | 'pearl' | 'boot';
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

export interface Game {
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
  /** Ticks left before a tangled line can be cast again. */
  tangle: number;
  /** Radians from the positive x axis; y points down. */
  aim: number;
  line: Line;
  fish: Fish[];
  seed: number;
  nextId: number;
}
