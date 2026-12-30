import { describe, expect, it } from 'vitest';
import { LEVELS } from '../../src/game/rules/levels';
import { careful, careless, clearRate } from './players';

describe('balance', () => {
  it('B1 rarely lets careless casting win', () => {
    expect(clearRate(0, careless).rate).toBeLessThan(0.2);
    for (const level of [2, 3, 4]) expect(clearRate(level, careless).rate).toBeLessThan(0.05);
  });

  it('B2 lets a careful player clear every level', () => {
    LEVELS.forEach((_, level) => expect(clearRate(level, careful).rate, `level ${level + 1}`).toBeGreaterThan(0.8));
  });
});
