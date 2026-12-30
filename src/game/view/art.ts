import * as Phaser from 'phaser';
import { WATER_Y, WORLD } from '../rules/config';
import type { Fish, FishKind } from '../rules/types';
import * as scenery from './scenery';
import { paintSpecies, sizeOf, SWIMMERS, LOOKS, type Species } from './species';

/** Textures are painted at twice world size so they stay sharp when scaled up. */
export const RES = 2;
export const SLICES = 18;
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

export function createArt(scene: Phaser.Scene) {
  paint(scene, 'sky', WORLD.width, WATER_Y, scenery.paintSky);
  paint(scene, 'deep', WORLD.width, WORLD.height - WATER_Y, scenery.paintDeep);
  for (const [key, size, draw] of [
    ['boat', scenery.BOAT, scenery.paintBoat],
    ['fisher', scenery.FISHER, scenery.paintFisher],
    ['pearl', scenery.PEARL, scenery.paintPearl],
    ['boot', scenery.BOOT, scenery.paintBoot],
    ['hook', scenery.HOOK, scenery.paintHook],
    ['turtle', scenery.TURTLE, scenery.paintTurtle],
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
