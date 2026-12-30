import * as Phaser from 'phaser';
import { RES, SLICES } from './art';
import { sizeOf, type Species } from './species';
import { bodyWave, tailRate, turnTowards } from './motion';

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

  update(seconds: number, x: number, y: number, heading: 1 | -1, speed: number, hooked: boolean, calm: boolean, startled: number, tilt: number, noseTo?: number) {
    const { length, height } = sizeOf(this.species);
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
    // A hooked fish hangs mouth-up from the line.
    this.root.setPosition(x, y);
    const flip = Math.abs(this.facing) < 0.15 ? 0.15 * Math.sign(heading) : this.facing;
    // Squash and stretch with each thrash, keeping the volume.
    const stretch = hooked && !calm ? 1 + Math.sin(this.phase * 2) * 0.07 : 1;
    this.root.setScale(flip * stretch, 1 / stretch);
    // On the spinner the nose stays at the hook, whichever way the body hangs.
    if (noseTo !== undefined) this.root.rotation = noseTo - (flip > 0 ? 0 : Math.PI);
    else this.root.rotation = hooked ? -Math.sign(flip) * 1.15 + (calm ? 0 : Math.sin(this.phase * 0.5) * 0.18) : tilt * Math.sign(flip);
  }

  destroy() {
    this.root.destroy(true);
  }
}
