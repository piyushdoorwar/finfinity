import { STEP } from './config';
import { step } from './game';
import type { Game } from './types';

const MAX_CATCH_UP = 0.25;

/** Turns variable frame times into fixed simulation steps. */
export function createLoop(game: Game) {
  let owed = 0;
  return {
    paused: false,
    advance(ms: number) {
      if (this.paused) {
        owed = 0;
        return;
      }
      owed += Math.min(ms / 1000, MAX_CATCH_UP);
      while (owed >= STEP - 1e-9) {
        step(game);
        owed -= STEP;
      }
    },
  };
}
