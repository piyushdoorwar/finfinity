import { ORIGIN } from './config';

export const GUIDE_LENGTH = 90;

/** End of the aim guide. It depends on the aim alone, so it cannot predict a hit. */
export const guideEnd = (aim: number, origin = ORIGIN) => ({
  x: origin.x + Math.cos(aim) * GUIDE_LENGTH,
  y: origin.y + Math.sin(aim) * GUIDE_LENGTH,
});
