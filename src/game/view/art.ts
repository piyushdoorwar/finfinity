import * as Phaser from 'phaser';
import type { Fish, FishKind } from '../rules/types';
import { frameAt, LOOPS, RES, type LoopName } from './loops';
import { THING_NAMES, type Order } from './paintings';
import * as scenery from './scenery';
import { LENGTH, LOOKS, SWIMMERS, type Species } from './species';
import { order, type Picture } from './studio';

export { RES };
export const SLICES = 18;
export const BACK_RES = 1.5;
export const SOFT_RES = 0.5;
/** Horizontal strips of a weed, so it can sway more towards the tip. */
export const STRIPS = 28;

/** Which portrait a fish wears. A2: looks only. */
export const speciesOf = (fish: { id: number; kind: FishKind }) => {
  const list = SWIMMERS[fish.kind as Fish['kind']];
  return list?.[fish.id % list.length];
};
export const textureOf = (fish: { id: number; kind: FishKind }) => speciesOf(fish) ?? (fish.kind === 'turtle' ? 'turtle0' : fish.kind);

/** The texture for a moment of a loop, or the first frame while the rest are still being made. */
export function frameOf(scene: Phaser.Scene, name: LoopName, time: number) {
  const key = `${name}${frameAt(name, time)}`;
  return scene.textures.exists(key) ? key : `${name}0`;
}

export type Art = Map<string, Picture>;
type Lake = { width: number; height: number };

/** Orders everything the scene needs before it can open. */
export async function prepareArt(lake: Lake, signal: AbortSignal): Promise<Art> {
  const orders: Order[] = [
    // The longest jobs first, so that they run side by side.
    { art: 'sky', res: BACK_RES, lake },
    { art: 'bed', res: BACK_RES, lake },
    // Open water and the far reef are soft, so they need few pixels.
    { art: 'far', res: 1, lake },
    { art: 'water', res: SOFT_RES, lake },
    ...(Object.keys(LOOPS) as LoopName[]).map((name) => ({ art: `${name}:0`, res: RES })),
    ...[...Object.keys(scenery.WEEDS), ...THING_NAMES].map((art) => ({ art, res: RES })),
    ...(Object.keys(LOOKS) as Species[]).map((art) => ({ art, res: (LENGTH[art] * RES) / 200 })),
  ];
  return new Map(await Promise.all(orders.map(async (what) => [what.art, await order(what, signal)] as const)));
}

/** Loop frames are named "octopus0" and so on. */
function hang(scene: Phaser.Scene, art: string, picture: Picture) {
  const texture = scene.textures.createCanvas(art.replace(':', ''), picture.width, picture.height)!;
  texture.context.drawImage(picture, 0, 0);
  texture.refresh();
  if ('close' in picture) picture.close();
  return texture;
}

export function createArt(scene: Phaser.Scene, art: Art) {
  for (const [name, picture] of art) {
    const { width, height } = picture;
    const texture = hang(scene, name, picture);
    if (name in scenery.WEEDS) {
      const step = height / STRIPS;
      for (let i = 0; i < STRIPS; i++) texture.add(i, 0, 0, i * step, width, Math.min(step + 1.5, height - i * step));
    }
    if (name in LOOKS) {
      // Vertical slices let the body wave without a mesh.
      const step = width / SLICES;
      for (let i = 0; i < SLICES; i++) texture.add(i, 0, i * step, 0, Math.min(step + 1.5, width - i * step), height);
    }
  }
  // The rest of each loop arrives while the menu is up.
  const gone = new AbortController();
  scene.events.once('destroy', () => gone.abort());
  for (const name of Object.keys(LOOPS) as LoopName[]) {
    for (let i = 1; i < LOOPS[name].count; i++) {
      const frame = `${name}:${i}`;
      order({ art: frame, res: RES }, gone.signal).then((picture) => {
        if (!gone.signal.aborted) hang(scene, frame, picture);
      });
    }
  }
}
