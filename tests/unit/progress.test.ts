import { describe, expect, it } from 'vitest';
import { loadProgress, saveResult } from '../../src/game/progress';
import { LEVELS } from '../../src/game/rules/levels';

describe('progress', () => {
  it('G1 carries the score on a clear, and G3 keeps the bank after a failure', () => {
    const start = loadProgress();
    expect(start).toEqual({ level: 0, bank: 0, best: 0 });
    const cleared = saveResult(start, 600, true);
    expect(cleared).toEqual({ level: 1, bank: 600, best: 600 });
    expect(saveResult(cleared, 700, false)).toEqual({ level: 1, bank: 600, best: 700 });
  });

  it('G4 starts over after the last level, keeping the best total', () => {
    const last = { level: LEVELS.length - 1, bank: 7000, best: 7000 };
    expect(saveResult(last, 9000, true)).toEqual({ level: 0, bank: 0, best: 9000 });
  });
});
