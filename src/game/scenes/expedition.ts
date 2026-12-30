import * as Phaser from 'phaser';
import { FISH, ORIGIN, WATER_Y, WORLD } from '../rules/config';
import { guideEnd } from '../rules/guide';
import type { Fish } from '../rules/types';
import { bindInput } from '../input';
import type { Session } from '../session';

/** Draws placeholder shapes from the game state. It never decides a result. */
class ExpeditionScene extends Phaser.Scene {
  private layer!: Phaser.GameObjects.Graphics;
  private input_!: ReturnType<typeof bindInput>;

  constructor(private session: Session, private stage: HTMLElement) {
    super('expedition');
  }

  create() {
    this.drawBackdrop(this.add.graphics());
    this.layer = this.add.graphics();
    this.input_ = bindInput(this.stage, this.game.canvas, this.session);
    this.stage.dataset.ready = 'true';
    this.events.once('destroy', () => this.input_.destroy());
  }

  update(_time: number, delta: number) {
    this.input_.update(delta / 1000);
    this.session.advance(delta);
    this.draw();
  }

  private drawBackdrop(g: Phaser.GameObjects.Graphics) {
    g.fillStyle(0xbfe6f2).fillRect(0, 0, WORLD.width, WATER_Y);
    g.fillGradientStyle(0x2aa7a0, 0x2aa7a0, 0x0b3a55, 0x0b3a55).fillRect(0, WATER_Y, WORLD.width, WORLD.height - WATER_Y);
    g.fillStyle(0x8a7350).fillRect(0, WORLD.height - 14, WORLD.width, 14);
    g.lineStyle(3, 0xffffff, 0.6).lineBetween(0, WATER_Y, WORLD.width, WATER_Y);
    // Boat and fisher.
    g.fillStyle(0x7a3f24).fillPoints(
      [{ x: 340, y: 94 }, { x: 460, y: 94 }, { x: 436, y: 118 }, { x: 364, y: 118 }].map((p) => new Phaser.Math.Vector2(p.x, p.y)),
      true,
    );
    g.fillStyle(0x27303f).fillRect(370, 64, 18, 30).fillCircle(379, 55, 10);
    g.lineStyle(3, 0x27303f).lineBetween(384, 74, ORIGIN.x, ORIGIN.y - 30).lineBetween(ORIGIN.x, ORIGIN.y - 30, ORIGIN.x, ORIGIN.y);
  }

  private drawFish(g: Phaser.GameObjects.Graphics, fish: Fish, x: number, y: number) {
    const { radius } = FISH[fish.kind];
    const facing = fish.vx < 0 ? -1 : 1;
    g.fillStyle(fish.kind === 'small' ? 0xdfe9ef : 0xf2a53a);
    g.fillEllipse(x, y, radius * 2.2, radius * 1.4);
    g.fillTriangle(x - facing * radius, y, x - facing * radius * 1.7, y - radius * 0.7, x - facing * radius * 1.7, y + radius * 0.7);
    g.fillStyle(0x10202c).fillCircle(x + facing * radius * 0.6, y - radius * 0.15, Math.max(2, radius * 0.12));
  }

  private draw() {
    const { game } = this.session;
    const { line } = game;
    const g = this.layer.clear();
    for (const fish of game.fish) this.drawFish(g, fish, fish.x, fish.y);
    if (line.phase === 'ready') {
      const end = guideEnd(game.aim);
      for (let i = 1; i <= 8; i++) {
        g.fillStyle(0xffffff, 0.9 - i * 0.08);
        g.fillCircle(ORIGIN.x + ((end.x - ORIGIN.x) * i) / 8, ORIGIN.y + ((end.y - ORIGIN.y) * i) / 8, 3);
      }
      return;
    }
    g.lineStyle(2, 0xffffff, 0.9).lineBetween(ORIGIN.x, ORIGIN.y, line.x, line.y);
    if (line.caught) this.drawFish(g, line.caught, line.x, line.y);
    g.fillStyle(0xffdd55).fillCircle(line.x, line.y, 5);
  }
}

export function startRenderer(stage: HTMLElement, session: Session) {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: stage,
    width: WORLD.width,
    height: WORLD.height,
    banner: false,
    audio: { noAudio: true },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: new ExpeditionScene(session, stage),
  });
  return () => game.destroy(true);
}
