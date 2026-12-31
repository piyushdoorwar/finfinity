import * as Phaser from 'phaser';
import { RES, SLICES } from './art';
import { mouthOf, sizeOf, type Species } from './species';
import { bodyWave, hang, tailRate, turnTowards, type Point } from './motion';

/** One drawn fish: a row of slices that ripple from nose to tail. */
export class FishSprite {
  readonly root: Phaser.GameObjects.Container;
  private slices: Phaser.GameObjects.Image[] = [];
  private phase = Math.random() * Math.PI * 2;
  private facing: number;

  constructor(scene: Phaser.Scene, private species: Species, facing: 1 | -1) {
    this.facing = facing;
    const { length } = sizeOf(species);
    for (let i = 0; i < SLICES; i++) {
      this.slices.push(
        scene.add.image(-length / 2 + (i * length) / SLICES, 0, species, i).setOrigin(0, 0.5).setScale(1 / RES),
      );
    }
    this.root = scene.add.container(0, 0, this.slices).setDepth(3);
  }

  update(seconds: number, x: number, y: number, heading: 1 | -1, speed: number, pull: Point | null, calm: boolean, startled: number, tilt: number) {
    const { length, height } = sizeOf(this.species);
    const hooked = pull !== null;
    this.phase += seconds * tailRate(speed, hooked) * (1 + startled);
    this.facing = turnTowards(this.facing, heading, seconds);
    const amplitude = height * (hooked ? (calm ? 0.12 : 0.24) : 0.12);
    const offsets = this.slices.map((_, i) => bodyWave(1 - (i + 0.5) / SLICES, this.phase, amplitude));
    this.slices.forEach((slice, i) => {
      slice.y = offsets[i];
      const next = offsets[Math.min(i + 1, SLICES - 1)];
      const previous = offsets[Math.max(i - 1, 0)];
      slice.rotation = Math.atan2(next - previous, (2 * length) / SLICES) * 0.5;
    });
    this.root.setPosition(x, y).setDepth(hooked ? 3.2 : 3);
    const flip = Math.abs(this.facing) < 0.15 ? 0.15 * Math.sign(heading) : this.facing;
    // Squash and stretch with each thrash, keeping the volume.
    const stretch = hooked && !calm ? 1 + Math.sin(this.phase * 2) * 0.07 : 1;
    this.root.setScale(flip * stretch, 1 / stretch);
    this.root.rotation = tilt * Math.sign(flip);
    if (pull) {
      // C1: it hangs by the mouth, which stays on the hook as the body thrashes.
      const mouth = mouthOf(this.species);
      const grip = { x: mouth.x * Math.abs(flip) * stretch, y: (mouth.y + offsets[SLICES - 1]) / stretch };
      const held = hang({ x, y }, grip, flip < 0 ? -1 : 1, pull, calm ? 0 : Math.sin(this.phase * 0.5) * 0.16);
      this.root.setPosition(held.x, held.y).setRotation(held.rotation);
    }
  }

  /** Z3: deeper fish take on the colour of the water. */
  shade(tint: number) {
    for (const slice of this.slices) slice.setTint(tint);
  }

  destroy() {
    this.root.destroy(true);
  }
}
