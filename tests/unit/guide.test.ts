import { describe, expect, it } from 'vitest';
import { ORIGIN } from '../../src/game/rules/config';
import { GUIDE_LENGTH, guideEnd } from '../../src/game/rules/guide';

describe('guide', () => {
  it('C4 shows direction with a short fixed length, whatever is in the water', () => {
    for (const aim of [0.2, Math.PI / 2, 2.9]) {
      const end = guideEnd(aim);
      expect(Math.hypot(end.x - ORIGIN.x, end.y - ORIGIN.y)).toBeCloseTo(GUIDE_LENGTH);
      expect(Math.atan2(end.y - ORIGIN.y, end.x - ORIGIN.x)).toBeCloseTo(aim);
    }
    expect(GUIDE_LENGTH).toBeLessThan(150);
  });
});
