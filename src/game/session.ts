import { cast, createGame } from './rules/game';
import { createLoop } from './rules/loop';
import { POWER_UPS } from './rules/config';
import { LEVELS } from './rules/levels';
import type { Game, PowerUp, Status } from './rules/types';
import { layoutFor } from './view/viewport';
import { loadProgress, newRun, saveResult } from './progress';

export interface Hud {
  score: number;
  seconds: number;
  casts: number;
  hits: number;
  misses: number;
  status: Status;
  paused: boolean;
  started: boolean;
  level: number;
  layout: Game['layout'];
  quota: number;
  streak: number;
  bestStreak: number;
  /** Score available to the shop before this level. */
  bank: number;
  best: number;
  /** Power-ups chosen for the next try. */
  cart: PowerUp[];
}

export const price = (cart: PowerUp[]) => cart.reduce((sum, item) => sum + POWER_UPS[item].price, 0);

/** Bridge between the Phaser scene and React: React hears only about visible changes. */
export function createSession(options: { seed?: number; duration?: number }) {
  const listeners = new Set<() => void>();
  let progress = loadProgress();
  let cart: PowerUp[] = [];
  const newGame = () =>
    createGame(options.seed ?? Math.floor(Math.random() * 2 ** 31), options.duration, progress.level, progress.bank - price(cart), cart, layoutFor(window.innerWidth, window.innerHeight));
  let game: Game = newGame();
  let saved = false;
  let loop = createLoop(game);
  let bestStreak = 0;
  // Nothing moves until Play is pressed.
  let started = false;
  loop.paused = true;
  const read = (): Hud => ({
    score: game.score,
    seconds: Math.ceil(game.timeLeft - 1e-9),
    casts: game.casts,
    hits: game.hits,
    misses: game.misses,
    status: game.status,
    paused: started && loop.paused,
    started,
    level: game.level,
    layout: game.layout,
    quota: game.quota,
    streak: game.streak,
    bestStreak,
    bank: progress.bank,
    best: progress.best,
    cart,
  });
  let hud = read();
  const publish = () => {
    const next = read();
    if ((Object.keys(next) as (keyof Hud)[]).every((key) => next[key] === hud[key])) return;
    hud = next;
    listeners.forEach((listener) => listener());
  };
  /** Shows the shop for the level to be played next. */
  const menu = () => {
    cart = [];
    game = newGame();
    loop = createLoop(game);
    loop.paused = true;
    started = false;
    publish();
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
    /** Starts the next level with whatever is in the cart. */
    play() {
      game = newGame();
      loop = createLoop(game);
      saved = false;
      bestStreak = 0;
      started = true;
      publish();
    },
    menu,
    newRun() {
      progress = newRun(progress);
      menu();
    },
    /** P2: adds or removes a power-up the score can cover. */
    toggle(item: PowerUp) {
      if (started) return;
      const next = cart.includes(item) ? cart.filter((i) => i !== item) : [...cart, item];
      if (price(next) > progress.bank) return;
      cart = next;
      // The water behind the shop shows the level as it will be played.
      game = newGame();
      loop = createLoop(game);
      loop.paused = true;
      publish();
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    hud: () => hud,
    advance(ms: number) {
      loop.advance(ms);
      bestStreak = Math.max(bestStreak, game.streak);
      if (game.status !== 'playing' && !saved) {
        saved = true;
        progress = saveResult(progress, game.score, game.status === 'cleared');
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
