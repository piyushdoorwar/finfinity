import { LEVELS } from './rules/levels';

export interface Progress {
  unlocked: number;
  best: number[];
}

const KEY = 'finfinity.progress';

export function loadProgress(): Progress {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (Number.isInteger(data?.unlocked) && Array.isArray(data.best)) {
      return { unlocked: Math.max(0, Math.min(data.unlocked, LEVELS.length - 1)), best: data.best };
    }
  } catch {
    // Blocked or damaged storage starts over instead of crashing.
  }
  return { unlocked: 0, best: [] };
}

/** R4: a clear unlocks the next level; the best score is kept either way. */
export function saveResult(progress: Progress, level: number, score: number, cleared: boolean): Progress {
  const best = [...progress.best];
  best[level] = Math.max(best[level] ?? 0, score);
  const unlocked = cleared ? Math.max(progress.unlocked, Math.min(level + 1, LEVELS.length - 1)) : progress.unlocked;
  const next = { unlocked, best };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Progress then lasts for this visit only.
  }
  return next;
}
