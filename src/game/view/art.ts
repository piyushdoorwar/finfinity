import * as Phaser from 'phaser';
import { WATER_Y } from '../rules/config';
import type { Fish, FishKind } from '../rules/types';
import * as scenery from './scenery';
import { BLEED } from './viewport';
import { paintSpecies, sizeOf, SWIMMERS, LOOKS, type Species } from './species';

/** Textures are painted at twice world size so they stay sharp when scaled up. */
export const RES = 2;
export const SLICES = 18;
export const BACK_RES = 1.5;
/** Horizontal strips of a weed, so it can sway more towards the tip. */
export const STRIPS = 14;

type Ctx = CanvasRenderingContext2D;

/** Which portrait a fish wears. A2: looks only. */
export const speciesOf = (fish: { id: number; kind: FishKind }) => {
  const list = SWIMMERS[fish.kind as Fish['kind']];
  return list?.[fish.id % list.length];
};
export const textureOf = (fish: { id: number; kind: FishKind }) => speciesOf(fish) ?? fish.kind;

function paint(scene: Phaser.Scene, key: string, width: number, height: number, draw: (c: Ctx) => void) {
  const texture = scene.textures.createCanvas(key, Math.ceil(width * RES), Math.ceil(height * RES))!;
  const c = texture.context;
  c.scale(RES, RES);
  draw(c);
  texture.refresh();
  return texture;
}

export function createArt(scene: Phaser.Scene, lake: { width: number; height: number }) {
  // The backgrounds reach past the play area, at a lower resolution to spare memory.
  const wide = lake.width + 2 * BLEED.x;
  for (const [key, height, above, draw] of [
    ['sky', WATER_Y + BLEED.top, BLEED.top, (c: Ctx) => scenery.paintSky(c, lake.width)],
    ['deep', lake.height - WATER_Y + BLEED.bottom, 0, (c: Ctx) => scenery.paintDeep(c, lake.width, lake.height)],
  ] as const) {
    const texture = scene.textures.createCanvas(key, wide * BACK_RES, height * BACK_RES)!;
    texture.context.scale(BACK_RES, BACK_RES);
    texture.context.translate(BLEED.x, above);
    draw(texture.context);
    texture.refresh();
  }
  for (const [key, size, draw] of [
    ['boat', scenery.BOAT, scenery.paintBoat],
    ['fisher', scenery.FISHER, scenery.paintFisher],
    ['pearl', scenery.PEARL, scenery.paintPearl],
    ['boot', scenery.BOOT, scenery.paintBoot],
    ['hook', scenery.HOOK, scenery.paintHook],
    ['turtle', scenery.TURTLE, scenery.paintTurtle],
    ['ink', { width: scenery.INK_ART, height: scenery.INK_ART }, scenery.paintInk],
  ] as const) {
    paint(scene, key, size.width, size.height, draw);
  }
  for (const [weed, { width, height }] of Object.entries(scenery.WEEDS) as [scenery.Weed, { width: number; height: number }][]) {
    const texture = paint(scene, weed, width, height, scenery.paintWeed[weed]);
    const step = (height * RES) / STRIPS;
    for (let i = 0; i < STRIPS; i++) texture.add(i, 0, 0, i * step, width * RES, Math.min(step + 1.5, height * RES - i * step));
  }
  for (const species of Object.keys(LOOKS) as Species[]) {
    const { length, height } = sizeOf(species);
    const texture = paint(scene, species, length, height, (c) => {
      c.scale(length / 200, length / 200);
      paintSpecies(c, species);
    });
    // Vertical slices let the body wave without a mesh.
    const step = (length * RES) / SLICES;
    for (let i = 0; i < SLICES; i++) {
      texture.add(i, 0, i * step, 0, Math.min(step + 1.5, length * RES - i * step), Math.ceil(height * RES));
    }
  }
}
