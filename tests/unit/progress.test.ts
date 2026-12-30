import { describe, expect, it } from 'vitest';
import { loadProgress, saveResult } from '../../src/game/progress';

describe('progress', () => {
  it('R4 unlocks the next level on a clear and keeps the best score', () => {
    const start = loadProgress();
    expect(start).toEqual({ unlocked: 0, best: [] });
    expect(saveResult(start, 0, 100, false).unlocked).toBe(0);
    const cleared = saveResult(start, 0, 500, true);
    expect(cleared.unlocked).toBe(1);
    expect(saveResult(cleared, 0, 200, true).best[0]).toBe(500);
    expect(saveResult({ unlocked: 4, best: [] }, 4, 1, true).unlocked).toBe(4);
  });
});
