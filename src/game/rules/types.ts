export type FishKind = 'small' | 'large';
export type Status = 'playing' | 'cleared' | 'failed';
export type Phase = 'ready' | 'casting' | 'returning';

export interface Fish {
  id: number;
  kind: FishKind;
  x: number;
  y: number;
  vx: number;
}

export interface Line {
  phase: Phase;
  x: number;
  y: number;
  caught: Fish | null;
}

export interface Game {
  status: Status;
  tick: number;
  durationTicks: number;
  timeLeft: number;
  score: number;
  casts: number;
  hits: number;
  /** Radians from the positive x axis; y points down. */
  aim: number;
  line: Line;
  fish: Fish[];
  seed: number;
  nextId: number;
}
