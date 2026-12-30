import { LEVELS } from './rules/levels';

export interface Progress {
  /** The level to play next. */
  level: number;
  /** Score held on arriving at that level's shop. */
  bank: number;
  /** Highest total any run has reached. */
  best: number;
}

const KEY = 'finfinity.run';
const fresh = (best = 0): Progress => ({ level: 0, bank: 0, best });

export function loadProgress(): Progress {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if ([data?.level, data?.bank, data?.best].every((n) => Number.isInteger(n) && n >= 0) && data.level < LEVELS.length) {
      return { level: data.level, bank: data.bank, best: data.best };
    }
  } catch {
    // Blocked or damaged storage starts over instead of crashing.
  }
  return fresh();
}

function save(progress: Progress): Progress {
  try {
    localStorage.setItem(KEY, JSON.stringify(progress));
  } catch {
    // Progress then lasts for this visit only.
  }
  return progress;
}

/** G1, G3: a clear carries the score on; a failure leaves the bank as it was. */
export function saveResult(progress: Progress, score: number, cleared: boolean): Progress {
  const best = Math.max(progress.best, score);
  if (!cleared) return save({ ...progress, best });
  // The last level ends the run.
  if (progress.level === LEVELS.length - 1) return save(fresh(best));
  return save({ level: progress.level + 1, bank: score, best });
}

export const newRun = (progress: Progress) => save(fresh(progress.best));
