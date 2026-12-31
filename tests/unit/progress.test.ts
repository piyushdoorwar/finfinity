import { describe, expect, it } from 'vitest';
import { loadProgress, saveResult } from '../../src/game/progress';

describe('progress', () => {
  it('G1 carries the score on a clear, and G3 keeps the bank after a failure', () => {
    const start = loadProgress();
    expect(start).toEqual({ level: 0, bank: 0, best: 0 });
    const cleared = saveResult(start, 600, true);
    expect(cleared).toEqual({ level: 1, bank: 600, best: 600 });
    expect(saveResult(cleared, 700, false)).toEqual({ level: 1, bank: 600, best: 700 });
  });

  it('E1 goes on past level 10, and past any level', () => {
    for (const level of [9, 10, 250]) expect(saveResult({ level, bank: 7000, best: 7000 }, 9000, true)).toEqual({ level: level + 1, bank: 9000, best: 9000 });
  });
});
