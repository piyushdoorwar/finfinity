/** How the 800 × 600 play area sits in a window of any shape: as large as fits, in the middle. */
import { WORLD } from '../rules/config';

/** How far scenery is painted beyond the play area, to each side and above and below. */
export const BLEED = { x: 560, top: 720, bottom: 720 };

type World = { width: number; height: number };

export const fitZoom = (width: number, height: number, world: World = WORLD) => Math.min(width / world.width, height / world.height);

/** U1: which lake a window of this shape gets. */
export const layoutFor = (width: number, height: number) => (height > width ? 'tall' : 'wide');

/** A point in the window's pixels, relative to the canvas, in world units. */
export function toWorld(width: number, height: number, x: number, y: number, world: World = WORLD) {
  const zoom = fitZoom(width, height, world);
  return { x: (x - width / 2) / zoom + world.width / 2, y: (y - height / 2) / zoom + world.height / 2 };
}
