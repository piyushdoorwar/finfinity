import { cast, createGame } from './rules/game';
import { createLoop } from './rules/loop';
import type { Game, Status } from './rules/types';

export interface Hud {
  score: number;
  seconds: number;
  casts: number;
  hits: number;
  status: Status;
  paused: boolean;
}

/** Bridge between the Phaser scene and React: React hears only about visible changes. */
export function createSession(options: { seed?: number; duration?: number }) {
  const listeners = new Set<() => void>();
  const newGame = () => createGame(options.seed ?? Math.floor(Math.random() * 2 ** 31), options.duration);
  let game: Game = newGame();
  let loop = createLoop(game);
  const read = (): Hud => ({
    score: game.score,
    seconds: Math.ceil(game.timeLeft - 1e-9),
    casts: game.casts,
    hits: game.hits,
    status: game.status,
    paused: loop.paused,
  });
  let hud = read();
  const publish = () => {
    const next = read();
    if ((Object.keys(next) as (keyof Hud)[]).every((key) => next[key] === hud[key])) return;
    hud = next;
    listeners.forEach((listener) => listener());
  };

  return {
    get game() {
      return game;
    },
    get paused() {
      return loop.paused;
    },
    get active() {
      return !loop.paused && game.status === 'playing';
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    hud: () => hud,
    advance(ms: number) {
      loop.advance(ms);
      publish();
    },
    cast() {
      if (this.active) cast(game);
      publish();
    },
    setPaused(paused: boolean) {
      if (game.status !== 'playing') return;
      loop.paused = paused;
      publish();
    },
    restart() {
      game = newGame();
      loop = createLoop(game);
      publish();
    },
  };
}

export type Session = ReturnType<typeof createSession>;
