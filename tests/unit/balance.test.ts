import { describe, expect, it } from 'vitest';
import { POWER_UPS } from '../../src/game/rules/config';
import { LEVELS } from '../../src/game/rules/levels';
import type { PowerUp } from '../../src/game/rules/types';
import { careful, careless, casual, earnings, runs } from './players';

describe('balance', () => {
  it('B1 rarely lets careless casting win', () => {
    const passed = runs(careless);
    expect(passed[0]).toBeLessThan(0.2);
    expect(passed[2]).toBeLessThan(0.02);
  });

  it('H2 lets a careful player finish a run in either lake without buying anything', () => {
    expect(runs(careful).at(-1)).toBeGreaterThan(0.8);
    expect(runs(careful, 200, 'tall').at(-1), 'tall lake').toBeGreaterThan(0.8);
  });

  it('B3 makes every power-up worth its price to someone still learning', () => {
    for (const item of Object.keys(POWER_UPS) as PowerUp[]) {
      const gain = LEVELS.slice(1).map((_, i) => earnings(i + 1, casual, [item], 100) - earnings(i + 1, casual, [], 100));
      const average = gain.reduce((a, b) => a + b, 0) / gain.length;
      expect(average, item).toBeGreaterThan(POWER_UPS[item].price);
    }
  });
});
