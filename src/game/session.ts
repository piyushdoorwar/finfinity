import { cast, createGame } from './rules/game';
import { createLoop } from './rules/loop';
import { LEVELS } from './rules/levels';
import type { Game, Status } from './rules/types';
import { loadProgress, saveResult } from './progress';

export interface Hud {
  score: number;
  seconds: number;
  casts: number;
  hits: number;
  status: Status;
  paused: boolean;
  started: boolean;
  level: number;
  quota: number;
  streak: number;
  /** Highest level that may be played. */
  unlocked: number;
  best: number;
}

/** Bridge between the Phaser scene and React: React hears only about visible changes. */
export function createSession(options: { seed?: number; duration?: number }) {
  const listeners = new Set<() => void>();
  let progress = loadProgress();
  const newGame = (level: number) => createGame(options.seed ?? Math.floor(Math.random() * 2 ** 31), options.duration, level);
  let game: Game = newGame(Math.min(progress.unlocked, LEVELS.length - 1));
  let saved = false;
  let loop = createLoop(game);
  // Nothing moves until Play is pressed.
  let started = false;
  loop.paused = true;
  const read = (): Hud => ({
    score: game.score,
    seconds: Math.ceil(game.timeLeft - 1e-9),
    casts: game.casts,
    hits: game.hits,
    status: game.status,
    paused: started && loop.paused,
    started,
    level: game.level,
    quota: game.quota,
    streak: game.streak,
    unlocked: progress.unlocked,
    best: progress.best[game.level] ?? 0,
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
    /** Starts a fresh round of a level that is unlocked. */
    play(level: number) {
      if (level > progress.unlocked || level >= LEVELS.length) return;
      game = newGame(level);
      loop = createLoop(game);
      saved = false;
      started = true;
      publish();
    },
    /** Back to the level list. */
    menu() {
      game = newGame(game.level);
      loop = createLoop(game);
      loop.paused = true;
      started = false;
      saved = false;
      publish();
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    hud: () => hud,
    advance(ms: number) {
      loop.advance(ms);
      if (game.status !== 'playing' && !saved) {
        saved = true;
        progress = saveResult(progress, game.level, game.score, game.status === 'cleared');
      }
      publish();
    },
    cast() {
      if (this.active) cast(game);
      publish();
    },
    setPaused(paused: boolean) {
      if (!started || game.status !== 'playing') return;
      loop.paused = paused;
      publish();
    },
  };
}

export type Session = ReturnType<typeof createSession>;
