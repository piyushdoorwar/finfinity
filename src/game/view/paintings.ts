/** Every painting by name, so that a worker can be asked for one. Free of the page and of the engine. */
import { WATER_Y } from '../rules/config';
import * as creatures from './creatures';
import { LOOPS, type LoopName } from './loops';
import { sheet } from './relief';
import * as scenery from './scenery';
import { LOOKS, paintSpecies, type Species } from './species';
import * as tackle from './tackle';
import { BLEED } from './viewport';

type Ctx = CanvasRenderingContext2D;
type Size = { width: number; height: number };

export interface Order {
  /** A name below, a fish, a plant, or a loop and its frame, such as "octopus:5". */
  art: string;
  /** Pixels to a unit of the drawing. */
  res: number;
  /** The lake a backdrop is painted for. */
  lake?: Size;
}

const THINGS: Record<string, [Size, (c: Ctx) => void]> = {
  boatback: [tackle.BOAT, tackle.paintBoatBack],
  boat: [tackle.BOAT, tackle.paintBoat],
  fisher: [tackle.FISHER, tackle.paintFisher],
  pearl: [tackle.PEARL, tackle.paintPearl],
  boot: [tackle.BOOT, tackle.paintBoot],
  hook: [tackle.HOOK, tackle.paintHook],
  front: [scenery.FRONT_ART, scenery.paintFront],
  cloud: [scenery.CLOUD, scenery.paintCloud],
  bubble: [{ width: scenery.BUBBLE, height: scenery.BUBBLE }, scenery.paintBubble],
  ink: [{ width: creatures.INK_ART, height: creatures.INK_ART }, creatures.paintInk],
};
export const THING_NAMES = Object.keys(THINGS);

/** Backdrops reach past the play area by BLEED; `above` is how far they rise over their own zero line. */
const BACKDROPS: Record<string, (lake: Size) => { height: number; above: number; draw: (c: Ctx) => void }> = {
  sky: ({ width }) => ({ height: WATER_Y + BLEED.top, above: BLEED.top, draw: (c) => scenery.paintSky(c, width) }),
  water: ({ width, height }) => ({ height: height - WATER_Y + BLEED.bottom, above: 0, draw: (c) => scenery.paintWater(c, width, height) }),
  far: ({ width }) => ({ height: scenery.FAR, above: 0, draw: (c) => scenery.paintFar(c, width) }),
  bed: ({ width }) => ({ height: scenery.BED_ABOVE + BLEED.bottom, above: scenery.BED_ABOVE, draw: (c) => scenery.paintBed(c, width) }),
  deep: ({ width, height }) => ({ height: height - WATER_Y + BLEED.bottom, above: 0, draw: (c) => scenery.paintDeep(c, width, height) }),
};

export function paint({ art, res, lake }: Order): HTMLCanvasElement {
  const [name, frame] = art.split(':');
  let size: Size;
  let left = 0;
  let above = 0;
  let draw: (c: Ctx) => void;
  if (name in BACKDROPS) {
    const backdrop = BACKDROPS[name](lake!);
    ({ above, draw } = backdrop);
    left = BLEED.x;
    size = { width: lake!.width + 2 * BLEED.x, height: backdrop.height };
  } else if (name in LOOPS) {
    const loop = LOOPS[name as LoopName];
    size = loop.size;
    draw = (c) => loop.draw(c, Number(frame) / loop.count);
  } else if (name in LOOKS) {
    size = { width: 200, height: LOOKS[name as Species].height };
    draw = (c) => paintSpecies(c, name as Species);
  } else if (name in scenery.WEEDS) {
    size = scenery.WEEDS[name as scenery.Weed];
    draw = scenery.paintWeed[name as scenery.Weed];
  } else {
    [size, draw] = THINGS[name];
  }
  const canvas = sheet(Math.ceil(size.width * res), Math.ceil(size.height * res));
  const c = canvas.getContext('2d')!;
  c.scale(res, res);
  c.translate(left, above);
  draw(c);
  return canvas;
}
