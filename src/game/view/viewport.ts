/** How the 800 × 600 play area sits in a window of any shape: as large as fits, in the middle. */
import { WORLD } from '../rules/config';

/** How far scenery is painted beyond the play area, to each side and above and below. */
export const BLEED = { x: 560, top: 720, bottom: 720 };

export const fitZoom = (width: number, height: number) => Math.min(width / WORLD.width, height / WORLD.height);

/** A point in the window's pixels, relative to the canvas, in world units. */
export function toWorld(width: number, height: number, x: number, y: number) {
  const zoom = fitZoom(width, height);
  return { x: (x - width / 2) / zoom + WORLD.width / 2, y: (y - height / 2) / zoom + WORLD.height / 2 };
}
