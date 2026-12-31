import * as Phaser from 'phaser';
import { FISH, INK, MISS_SECONDS, TWIN, WATER_Y } from '../rules/config';
import { guideEnd } from '../rules/guide';
import { levelAt } from '../rules/levels';
import { drift, hookPoints, originOf } from '../rules/game';
import type { Fish, Game } from '../rules/types';
import { bindInput } from '../input';
import type { Session } from '../session';
import { BLEED, fitZoom } from '../view/viewport';
import { BACK_RES, createArt, prepareArt, type Art, frameOf, RES, SOFT_RES, speciesOf, STRIPS, textureOf } from '../view/art';
import { ANEMONE, INK_ART, TURTLE } from '../view/creatures';
import { BED_ABOVE, BUBBLE, FAR, WEEDS, type Weed } from '../view/scenery';
import { BOAT, BOOT, HOOK, PEARL } from '../view/tackle';
import type { Audio } from '../view/audio';
import { detect, watch, type GameEvent, type Seen } from '../view/events';
import { FishSprite } from '../view/fish';
import { hang, lineCurve, spring, type Point } from '../view/motion';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  colour: number;
  gravity: number;
  ring?: boolean;
}

/** From the hook's bend to its eye. */
const EYE: Point = { x: HOOK.eye.x - HOOK.bend.x, y: HOOK.eye.y - HOOK.bend.y };

/** Where on the bed a swimmer's shadow falls, above the floor line. */
const SHADOW_LINE = 26;

/** A rounded, tapering rod or limb: a dark skin, its own colour, and a lit upper edge. */
function tube(g: Phaser.GameObjects.Graphics, points: Point[], from: number, to: number, [dark, body, lit]: readonly [number, number, number]) {
  for (const [colour, scale, lift] of [[dark, 1, 0], [body, 0.72, 0], [lit, 0.26, 0.2]]) {
    points.forEach((p, i) => {
      const width = (from + ((to - from) * i) / (points.length - 1)) * scale;
      const y = p.y - width * lift - (lift ? from * 0.1 : 0);
      g.fillStyle(colour).fillCircle(p.x, y, width / 2);
      const next = points[i + 1];
      if (next) g.lineStyle(width, colour).lineBetween(p.x, y, next.x, next.y + y - p.y);
    });
  }
}

/** Draws the game state and reacts to what happened. It never changes a result. */
class ExpeditionScene extends Phaser.Scene {
  private controls!: ReturnType<typeof bindInput>;
  private behind!: Phaser.GameObjects.Graphics;
  private rig!: Phaser.GameObjects.Graphics;
  private front!: Phaser.GameObjects.Graphics;
  private boat!: Phaser.GameObjects.Image;
  private boatBack!: Phaser.GameObjects.Image;
  private fisher!: Phaser.GameObjects.Image;
  private fish = new Map<number, FishSprite>();
  private particles: Particle[] = [];
  private bubbles: { x: number; y: number; size: number; speed: number; image: Phaser.GameObjects.Image }[] = [];
  private shown: Game | null = null;
  private seen!: Seen;
  private time_ = 0;
  private last = 0;
  private cheer = 0;
  private things = new Map<number, Phaser.GameObjects.Image>();
  // Springs give the boat and rod their weight.
  private dip = spring(90, 7);
  private bend = spring(160, 9);
  private windUp = 0;
  private hooks: Phaser.GameObjects.Image[] = [];
  /** C2: the point of each hook, seen through what it holds. */
  private barbs: Phaser.GameObjects.Image[] = [];
  private weeds: { strips: Phaser.GameObjects.Image[]; x: number; phase: number }[] = [];
  private anemones: Phaser.GameObjects.Image[] = [];
  private shadows!: Phaser.GameObjects.Graphics;
  private plane!: Phaser.GameObjects.Graphics;
  private glass!: Phaser.GameObjects.Graphics;
  private sky: Phaser.GameObjects.Image[] = [];
  private far!: Phaser.GameObjects.Image;
  private fronts: { image: Phaser.GameObjects.Image; x: number }[] = [];
  /** Z9: how far the view leans with the aim, from -1 to 1. */
  private lean = 0;
  private octopus!: Phaser.GameObjects.Image;
  private clouds: Phaser.GameObjects.Image[] = [];
  private jellies: Phaser.GameObjects.Image[] = [];
  /** How far the streaks have been carried. */
  private flow = 0;
  private stunned = 0;
  private schools!: Phaser.GameObjects.Graphics;
  /** The size of the lake this renderer painted. */
  private lake!: { width: number; height: number };
  private origin!: Point;
  private readonly calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(private session: Session, private stage: HTMLElement, private audio: Audio, private art: Art) {
    super('expedition');
  }

  create() {
    const { width, height } = this.session.game;
    this.lake = { width, height };
    this.origin = originOf(this.session.game);
    createArt(this, this.art);
    this.octopus = this.add.image(0, 0, 'octopus0').setScale(1 / RES).setDepth(3.5).setVisible(false);
    this.frame();
    this.scale.on('resize', this.frame, this);
    this.add.image(-BLEED.x, -BLEED.top, 'sky').setOrigin(0).setScale(1 / BACK_RES);
    this.add.image(-BLEED.x, WATER_Y, 'water').setOrigin(0).setScale(1 / SOFT_RES);
    this.sky = [0, 1, 2, 3, 4].map(() => this.add.image(0, 0, 'cloud').setDepth(0.1).setAlpha(0.95));
    const floor = this.lake.height;
    // A little wider than the view, so that its ends stay hidden as it shifts.
    this.far = this.add.image(this.lake.width / 2, floor - FAR, 'far').setOrigin(0.5, 0).setScale(1.03, 1).setDepth(0.3);
    this.schools = this.add.graphics().setDepth(0.5);
    this.add.image(-BLEED.x, floor - BED_ABOVE, 'bed').setOrigin(0).setScale(1 / BACK_RES).setDepth(0.8);
    this.shadows = this.add.graphics().setDepth(0.9);
    this.behind = this.add.graphics().setDepth(1);
    this.plane = this.add.graphics().setDepth(1.1);
    this.boatBack = this.add.image(0, 0, 'boatback').setOrigin(0.5, BOAT.waterline / BOAT.height).setDepth(3.9);
    this.boat = this.add.image(0, 0, 'boat').setOrigin(0.5, BOAT.waterline / BOAT.height).setDepth(5);
    this.fisher = this.add.image(this.origin.x - 28, WATER_Y, 'fisher').setOrigin(0.5, 1).setScale(1 / RES).setDepth(4);
    this.glass = this.add.graphics().setDepth(5.2);
    this.rig = this.add.graphics().setDepth(6);
    this.hooks = [0, 1].map(() => this.add.image(0, 0, 'hook').setOrigin(0.4, HOOK.bendY / HOOK.height).setScale(1 / RES).setDepth(6.5));
    this.barbs = [0, 1].map(() => this.add.image(0, 0, 'hook').setOrigin(0.4, HOOK.bendY / HOOK.height).setScale(1 / RES).setDepth(3.3).setCrop(0, 12.4 * RES, 5.4 * RES, 9.4 * RES));
    this.plant();
    this.front = this.add.graphics().setDepth(7);
    for (let i = 0; i < 26; i++) {
      this.bubbles.push({
        x: Math.random() * this.lake.width,
        y: WATER_Y + Math.random() * (this.lake.height - WATER_Y),
        size: 1 + Math.random() * 2.6,
        speed: 8 + Math.random() * 22,
        image: this.add.image(0, 0, 'bubble').setDepth(1.3),
      });
    }
    this.controls = bindInput(this.stage, this.game.canvas, this.session);
    this.events.once('destroy', () => this.controls.destroy());
    this.stage.dataset.ready = 'true';
  }

  /** Keeps the play area as large as fits, in the middle of whatever shape the window is. */
  private frame() {
    const { width, height } = this.scale;
    this.cameras.main.setSize(width, height).setZoom(fitZoom(width, height, this.lake)).centerOn(this.lake.width / 2, this.lake.height / 2);
  }

  /** Scenery that moves. It sits behind the fish and cannot be caught. */
  private plant() {
    // [plant, place, size, how far back on the bed]
    const beds: [Weed, number, number, number][] = [
      ['eelgrass', 468, 0.5, 42], ['eelgrass', 300, 0.55, 36], ['branching', 588, 0.6, 32], ['branching', 352, 0.6, 24], ['branching', 168, 0.8, 18],
      ['eelgrass', 112, 0.9, 6], ['eelgrass', 700, 0.95, 6], ['kelp', 14, 1, 6], ['kelp', 790, 0.85, 6],
      // Kelp curtains mark where the fish turn back.
      ['kelp', -14, 1.5, 6], ['kelp', -52, 1.15, 12], ['eelgrass', -120, 1.2, 6], ['kelp', -230, 1.3, 6], ['branching', -330, 1.1, 6], ['kelp', -450, 1.6, 6],
      ['kelp', 816, 1.45, 6], ['kelp', 858, 1.1, 12], ['eelgrass', 930, 1.25, 6], ['kelp', 1040, 1.35, 6], ['branching', 1140, 1.1, 6], ['kelp', 1260, 1.6, 6],
    ];
    const across = this.lake.width / 800;
    const floor = this.lake.height;
    const pools = this.add.graphics().setDepth(0.85);
    const pool = (x: number, y: number, wide: number) => {
      for (const [k, alpha] of [[1, 0.12], [0.72, 0.16], [0.44, 0.2]]) pools.fillStyle(0x08202f, alpha).fillEllipse(x, y, wide * k, wide * 0.24 * k);
    };
    beds.forEach(([weed, at, scale, back], n) => {
      // Inner beds spread across the lake; the curtains stay just outside its sides.
      const x = at < 0 ? at : at > 800 ? at - 800 + this.lake.width : at * across;
      const { width, height } = WEEDS[weed];
      pool(x, floor - back, width * scale * 1.1);
      const strips = Array.from({ length: STRIPS }, (_, i) => {
        const y = floor - back - height * scale * (1 - i / STRIPS);
        return this.add.image(x, y, weed, i).setOrigin(0.5, 0).setScale(scale / RES).setDepth(1.5).setTint(back > 20 ? 0xa8cdd4 : 0xffffff);
      });
      this.weeds.push({ strips, x, phase: n * 1.3 });
    });
    // Z4: weeds close to the eye, only beyond the sides of the play area.
    for (const [x, flip, scale] of [[-18, false, 1], [-230, true, 1.3], [this.lake.width + 18, true, 1], [this.lake.width + 230, false, 1.3]] as const) {
      const image = this.add.image(x, floor + 40, 'front').setOrigin(flip === x < 0 ? 0.5 : x < 0 ? 0.85 : 0.15, 1).setScale(scale / RES).setFlipX(flip).setDepth(5.5);
      this.fronts.push({ image, x });
    }
    for (const [at, scale, up] of [[0.12, 1, 6], [0.84, 0.78, 10]]) {
      pool(this.lake.width * at, floor - up, 84 * scale);
      this.anemones.push(this.add.image(this.lake.width * at, floor - up, 'anemone0').setOrigin(0.5, ANEMONE.foot / ANEMONE.height).setScale(scale / RES).setFlipX(scale < 1).setDepth(1.6));
    }
  }

  private drawScenery(seconds: number) {
    const t = this.calm ? this.time_ * 0.25 : this.time_;
    for (const weed of this.weeds) {
      weed.strips.forEach((strip, i) => {
        const up = 1 - i / STRIPS;
        strip.x = weed.x + (Math.sin(t * 1.1 + weed.phase + up * 2.4) * 11 + this.session.game.current * 22) * up * up;
      });
    }
    // Far-off schools: small, faint and slow.
    const g = this.schools.clear();
    const across = this.lake.width + 2 * BLEED.x;
    for (let school = 0; school < 3; school++) {
      const way = school % 2 ? -1 : 1;
      const lead = ((((t * (9 + school * 4) * way + school * 520) % across) + across) % across) - BLEED.x;
      const depth = WATER_Y + (this.lake.height - WATER_Y) * (0.22 + school * 0.24);
      for (let i = 0; i < 11; i++) {
        const x = lead - way * ((i * 37) % 120);
        const y = depth + ((i * 29) % 56) + Math.sin(t * 1.5 + i) * 3;
        g.fillStyle(0x042a45, 0.24).fillEllipse(x, y, 17, 6.5);
        g.fillTriangle(x - way * 7, y, x - way * 14, y - 4, x - way * 14, y + 4);
      }
    }
    this.anemones.forEach((image, i) => image.setTexture(frameOf(this, 'anemone', t + i * 2)));
    if (this.calm) return;
    // Far things move against the aim a little, near things with it.
    this.lean += (Math.cos(this.session.game.aim) - this.lean) * Math.min(1, seconds * 2.5);
    this.far.x = this.lake.width / 2 - this.lean * 9;
    this.schools.x = -this.lean * 6;
    for (const { image, x: home } of this.fronts) image.x = home + this.lean * 14;
  }

  update() {
    // Real elapsed time: Phaser smooths its delta, which would slow the clock on slow frames.
    const now = performance.now();
    const delta = this.last ? now - this.last : 0;
    this.last = now;
    const paused = this.session.paused && this.shown !== null;
    this.controls.update(delta / 1000);
    this.session.advance(delta);
    const { game } = this.session;
    if (game !== this.shown) this.reset(game);
    const result = detect(this.seen, game);
    this.seen = result.seen;
    result.events.forEach((event) => this.react(event, game));
    // The water keeps moving on the title screen, but holds still while paused mid-round.
    const seconds = paused && game.tick > 0 ? 0 : Math.min(delta / 1000, 0.05);
    this.time_ += seconds;
    this.cheer = Math.max(0, this.cheer - seconds);
    this.tweens.timeScale = seconds ? 1 : 0;
    this.drawWater(seconds);
    this.drawScenery(seconds);
    this.drawFish(game, seconds);
    this.drawOctopus(game);
    this.drawJellies(game);
    this.drawCurrent(game, seconds);
    this.stunned = Math.max(0, this.stunned - seconds);
    this.drawRig(game, seconds);
    this.drawParticles(seconds);
  }

  private reset(game: Game) {
    this.shown = game;
    this.seen = watch(game);
    this.fish.forEach((sprite) => sprite.destroy());
    this.fish.clear();
    this.things.forEach((image) => image.destroy());
    this.things.clear();
    this.particles = [];
    this.cheer = 0;
  }

  /** Z7: a swimmer's shadow on the bed: wide and faint from high up, small and dark near by. */
  private shadow(x: number, y: number, size: number) {
    const near = 1 - (this.lake.height - SHADOW_LINE - y) / 330;
    if (near <= 0) return;
    for (const [k, alpha] of [[1, 0.1], [0.75, 0.13], [0.5, 0.15]]) {
      const wide = size * (2.5 - near) * k;
      this.shadows.fillStyle(0x06202f, alpha * near).fillEllipse(x, this.lake.height - SHADOW_LINE, wide, wide * 0.24);
    }
  }

  /** Z9: deeper swimmers take on the colour of the water. */
  private deepTint(y: number) {
    const deep = Math.min(1, Math.max(0, (y - WATER_Y - 60) / (this.lake.height - WATER_Y - 60)));
    return Phaser.Display.Color.GetColor(255 - 70 * deep, 255 - 34 * deep, 255 - 8 * deep);
  }

  private drawOctopus(game: Game) {
    const { octopus } = game;
    this.octopus.setVisible(octopus !== null);
    if (octopus) {
      this.octopus
        .setTexture(frameOf(this, 'octopus', this.time_))
        .setPosition(octopus.x, octopus.y)
        .setFlipX(octopus.vx < 0)
        .setTint(this.deepTint(octopus.y));
      this.shadow(octopus.x, octopus.y, 40);
    }
    // The ink billows out, hangs, and thins away in its last moments.
    game.ink.forEach((cloud, i) => {
      const image = (this.clouds[i] ??= this.add.image(0, 0, 'ink').setDepth(4));
      const age = INK.seconds - cloud.ticks / 60;
      const spread = Math.min(1, 0.25 + age * 1.8);
      image
        .setVisible(true)
        .setPosition(cloud.x, cloud.y)
        .setScale((spread * INK.radius * 2.3) / (INK_ART * RES))
        .setRotation(age * 0.12)
        .setAlpha(Math.min(1, cloud.ticks / 90));
    });
    this.clouds.slice(game.ink.length).forEach((image) => image.setVisible(false));
  }

  private drawJellies(game: Game) {
    game.jellies.forEach((jelly, i) => {
      const image = (this.jellies[i] ??= this.add.image(0, 0, 'jellyfish0').setOrigin(0.5, 0.29).setScale(1 / RES).setDepth(3.4));
      this.shadow(jelly.x, jelly.y, 24);
      image.setTexture(frameOf(this, 'jellyfish', this.time_ + i)).setVisible(true).setPosition(jelly.x, jelly.y).setRotation((jelly.vx > 0 ? 1 : -1) * 0.12);
    });
    this.jellies.slice(game.jellies.length).forEach((image) => image.setVisible(false));
  }

  /** W3: streaks and arrows that follow the water's push. */
  private drawCurrent(game: Game, seconds: number) {
    if (!levelAt(game.level).current) return;
    const { current } = game;
    const strength = Math.abs(current);
    const way = Math.sign(current) || 1;
    this.flow += current * 150 * seconds;
    const span = this.lake.width + 200;
    for (let i = 0; i < 26; i++) {
      const x = ((((i * 173 + this.flow * (0.6 + (i % 4) * 0.2)) % span) + span) % span) - 100;
      const y = WATER_Y + 40 + ((i * 97) % (this.lake.height - WATER_Y - 100));
      this.behind.lineStyle(2, 0xd9fbff, 0.3 * strength).lineBetween(x, y, x + way * (16 + 30 * strength), y);
    }
    // Arrows under the boat: more of them the harder it runs.
    const arrows = Math.ceil(strength * 3);
    const x = this.origin.x + way * 62;
    const y = WATER_Y + 24;
    for (let i = 0; i < arrows; i++) {
      const at = x + way * (i * 14 + ((this.time_ * 18) % 14));
      this.behind.lineStyle(4, 0x06202f, 0.45).lineBetween(at - way * 6, y - 7, at + way * 2, y).lineBetween(at + way * 2, y, at - way * 6, y + 7);
      this.behind.lineStyle(2.4, 0xffe36b, 0.95).lineBetween(at - way * 6, y - 7, at + way * 2, y).lineBetween(at + way * 2, y, at - way * 6, y + 7);
    }
  }

  private react(event: GameEvent, game: Game) {
    this.audio.play(event, game.status === 'cleared');
    const { x, y } = game.line;
    if (event.type === 'splash') this.splash(event.x);
    if (event.type === 'hit') {
      this.burst(x, y, 12, 0xffffff, 90);
      this.particles.push({ x, y, vx: 0, vy: 0, age: 0, life: 0.35, size: 34, colour: 0xfff3b0, gravity: 0, ring: true });
      if (!this.calm) this.cameras.main.shake(110, 0.004);
    }
    if (event.type === 'cast') {
      this.windUp = 0.16;
      this.bend.kick(-9);
    }
    if (event.type === 'hit') this.dip.kick(46);
    if (event.type === 'sting') {
      this.stunned = 1;
      this.burst(x, y, 18, 0xff9be6, 140);
      this.popup(x, Math.max(WATER_Y + 60, y - 40), 'Stung!', 30, '#ffb8ee');
    }
    if (event.type === 'ink') this.popup(x, Math.max(WATER_Y + 60, y - 40), 'Inked!', 30, '#d9c4ff');
    if (event.type === 'miss' && game.line.y > WATER_Y) this.popup(x, Math.min(y, this.lake.height - 30), `Miss −${MISS_SECONDS}s`, 24, '#ffb3a3');
    if (event.type === 'landed') {
      this.dip.kick(event.fish.some((f) => f.kind === 'turtle') ? 100 : event.fish.some((f) => f.kind === 'large') ? 75 : 40);
      event.fish.forEach((fish, i) => this.time.delayedCall(i * 140, () => this.toCrate(fish)));
      if (event.value === 0) this.popup(this.origin.x + 56, this.origin.y - 24, 'Just a boot', 24, '#d9c79a');
      else {
        this.cheer = 0.8;
        this.burst(this.origin.x, this.origin.y, event.value > 80 ? 26 : 14, 0xffd84d, 150);
        this.popup(this.origin.x + 56, this.origin.y - 24, `+${event.value}`, event.value > 80 ? 34 : 26);
        if (event.streak > 1) this.popup(this.origin.x + 60, this.origin.y + 8, `${event.streak} in a row!`, 20, '#8ff7c8');
      }
    }
    if (event.type === 'quota') {
      this.popup(this.lake.width / 2, 210, 'Quota reached!', 40);
      this.burst(this.lake.width / 2, 210, 40, 0x9ff0c8, 260);
    }
  }

  /** The catch arcs from the rod into the crate, then squashes as it lands. */
  private toCrate(fish: { id: number; kind: Fish['kind'] }) {
    const image = this.add.image(this.origin.x, this.origin.y - 12, textureOf(fish)).setScale(0.8 / RES).setDepth(8);
    const from = { x: image.x, y: image.y };
    const to = { x: this.origin.x - 64, y: WATER_Y - 32 };
    this.tweens.addCounter({
      from: 0,
      to: 1,
      duration: 420,
      onUpdate: (tween) => {
        const k = tween.getValue() ?? 1;
        image.setPosition(from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k - Math.sin(k * Math.PI) * 58);
        image.setRotation(-k * Math.PI * 1.5);
      },
      onComplete: () => {
        this.tweens.add({ targets: image, scaleX: 0.7, scaleY: 0.15, alpha: 0, duration: 200, onComplete: () => image.destroy() });
      },
    });
  }

  private popup(x: number, y: number, label: string, size: number, color = '#ffe36b') {
    const text = this.add
      .text(x, y, label, { fontFamily: "'Anek Latin Variable', system-ui, sans-serif", fontSize: `${size}px`, fontStyle: 'bold', color, stroke: '#3a2400', strokeThickness: 5 })
      .setOrigin(0.5)
      .setResolution(RES)
      .setDepth(8)
      .setScale(0.5);
    this.tweens.add({ targets: text, scale: 1, duration: 220, ease: 'Back.Out' });
    this.tweens.add({ targets: text, y: y - 40, alpha: 0, delay: 500, duration: 700, onComplete: () => text.destroy() });
  }

  private burst(x: number, y: number, count: number, colour: number, force: number) {
    for (let i = 0; i < (this.calm ? count / 3 : count); i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = force * (0.4 + Math.random() * 0.6);
      this.particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, age: 0, life: 0.5 + Math.random() * 0.4, size: 1.5 + Math.random() * 2.5, colour, gravity: 160 });
    }
  }

  private splash(x: number) {
    for (let i = 0; i < 16; i++) {
      this.particles.push({ x: x + (Math.random() - 0.5) * 14, y: WATER_Y, vx: (Math.random() - 0.5) * 110, vy: -40 - Math.random() * 130, age: 0, life: 0.6, size: 1.5 + Math.random() * 2, colour: 0xeafcff, gravity: 420 });
    }
    this.particles.push({ x, y: WATER_Y, vx: 0, vy: 0, age: 0, life: 0.5, size: 28, colour: 0xffffff, gravity: 0, ring: true });
  }

  private wave(x: number) {
    return WATER_Y + Math.sin(x * 0.045 + this.time_ * 2.1) * 2.2 + Math.sin(x * 0.017 - this.time_ * 1.3) * 1.6;
  }

  private drawWater(seconds: number) {
    const g = this.behind.clear();
    this.shadows.clear();
    const t = this.calm ? this.time_ * 0.25 : this.time_;
    // Clouds.
    [[60, 24, 0.62, 6], [330, 14, 0.44, 4], [590, 46, 0.34, 8], [-340, 34, 0.5, 5], [1050, 20, 0.56, 7]].forEach(([offset, y, scale, speed], i) => {
      const x = ((offset + BLEED.x + t * speed) % (this.lake.width + 2 * BLEED.x)) - BLEED.x;
      this.sky[i].setPosition(x, y).setScale(scale / RES);
    });
    // Light rays.
    for (let i = -4; i < 10; i++) {
      const x = 60 + i * 135 + Math.sin(t * 0.35 + i * 1.7) * 30;
      const alpha = 0.055 + 0.025 * Math.sin(t * 0.8 + i * 2.3);
      // Stacked bands fade each ray out with depth.
      const bands = 14;
      const at = (dx: number, lean: number, k: number) => new Phaser.Math.Vector2(x + dx - lean * k, WATER_Y + this.lake.height * 0.72 * k);
      for (let band = 0; band < bands; band++) {
        const [top, bottom] = [band / bands, (band + 1) / bands];
        g.fillStyle(0xd8fff2, alpha * (1 - top) ** 1.4);
        g.fillPoints([at(0, 150, top), at(34, 94, top), at(34, 94, bottom), at(0, 150, bottom)], true);
      }
    }
    // Caustic glints below the surface.
    for (let i = 0; i < 22; i++) {
      const x = (i * 41 + Math.sin(t + i) * 14 + this.lake.width) % this.lake.width;
      g.lineStyle(1.5, 0xe8fffb, 0.12 + 0.1 * Math.sin(t * 2 + i * 1.3));
      g.lineBetween(x - 9, WATER_Y + 10 + (i % 4) * 9, x + 9, WATER_Y + 12 + (i % 4) * 9);
    }
    // Bubbles and specks.
    for (const b of this.bubbles) {
      b.y -= b.speed * seconds;
      if (b.y < WATER_Y + 6) {
        b.y = this.lake.height - 10;
        b.x = Math.random() * this.lake.width;
      }
      b.image.setPosition(b.x + Math.sin(t * 2 + b.speed) * 3, b.y).setScale((b.size * 2.4) / (BUBBLE * RES));
    }
    for (let i = 0; i < 40; i++) {
      const x = (i * 97 + t * (3 + (i % 5))) % this.lake.width;
      const y = WATER_Y + 20 + ((i * 53) % (this.lake.height - 150)) + Math.sin(t * 0.7 + i) * 6;
      g.fillStyle(0xd9fff6, 0.25).fillCircle(x, y, 1);
    }
    // Z8: the surface runs from the far shore to a near edge, with the boat in it.
    const right = this.lake.width + BLEED.x;
    const p = this.plane.clear();
    const FAR_EDGE = WATER_Y - 11;
    for (const [i, colour] of [0xa9dfe6, 0x86d3da, 0x62c8cd, 0x45bfc4].entries()) p.fillStyle(colour).fillRect(-BLEED.x, FAR_EDGE + i * 3, right + BLEED.x, 6);
    p.fillStyle(0x2c6a52, 0.35).fillRect(-BLEED.x, FAR_EDGE, right + BLEED.x, 2.5);
    // Ripples on the plane: finer further off.
    for (let i = 0; i < 90; i++) {
      const k = ((i * 37) % 100) / 100;
      const x = ((i * 211 + t * (4 + k * 10)) % (right + BLEED.x)) - BLEED.x;
      p.lineStyle(0.7 + k * 0.9, i % 3 ? 0xf2ffff : 0x1f8f9e, (i % 3 ? 0.5 : 0.4) * (0.6 + 0.4 * Math.sin(t * 2 + i))).lineBetween(x, FAR_EDGE + 2 + k * 9, x + 6 + k * 20, FAR_EDGE + 2 + k * 9);
    }
    const surface: Phaser.Math.Vector2[] = [];
    for (let x = -BLEED.x; x <= right; x += 10) surface.push(new Phaser.Math.Vector2(x, this.wave(x) + 2));
    // Looking through the near edge: what is below it is veiled by water.
    const w = this.glass.clear();
    for (const [depth, alpha] of [[7, 0.12], [13, 0.09], [19, 0.07], [25, 0.05], [31, 0.04]]) {
      w.fillStyle(0x2fb4c4, alpha).fillPoints([...surface, new Phaser.Math.Vector2(right, WATER_Y + depth), new Phaser.Math.Vector2(-BLEED.x, WATER_Y + depth)], true);
    }
    w.lineStyle(3.4, 0x1a93a4, 0.5).strokePoints(surface.map((s) => new Phaser.Math.Vector2(s.x, s.y + 2.4)));
    w.lineStyle(2, 0xf6ffff, 0.92).strokePoints(surface);
    // Foam gathers where the hull meets the water.
    for (let i = 0; i < 17; i++) {
      const x = this.origin.x - 78 + i * 9.2;
      w.fillStyle(0xffffff, 0.5 + 0.25 * Math.sin(t * 3 + i * 2)).fillEllipse(x, this.wave(x) + 2.4, 9 + 4 * Math.sin(t * 2 + i), 2.6);
    }
  }

  private drawFish(game: Game, seconds: number) {
    const alive = new Set<number>();
    const { line } = game;
    const show = (fish: Fish, x: number, y: number, pull: Point | null, side?: 1 | -1) => {
      alive.add(fish.id);
      if (fish.kind === 'pearl' || fish.kind === 'boot') return this.drawThing(fish, x, y, pull);
      const heading = side ?? (fish.vx < 0 ? -1 : 1);
      if (fish.kind === 'turtle') return this.drawTurtle(fish, x, y, heading, pull);
      let sprite = this.fish.get(fish.id);
      if (!sprite) this.fish.set(fish.id, (sprite = new FishSprite(this, speciesOf(fish)!, heading)));
      // A nearby hook makes a fish beat its tail harder. It does not change its path.
      const near = line.phase === 'casting' ? Math.max(0, 1 - Math.hypot(line.x - x, line.y - y) / 130) : 0;
      // Nose follows the climb or dive.
      const tilt = FISH[fish.kind].dip ? Math.cos(game.tick / 60 * 1.7 + fish.id * 2) * 0.28 : 0;
      sprite.update(seconds, x, y, heading, Math.abs(fish.vx), pull, this.calm, near * 2, tilt);
      sprite.shade(this.deepTint(y));
      this.shadow(x, y, FISH[fish.kind].radius * 1.7);
    };
    for (const fish of game.fish) show(fish, fish.x, fish.y, null);
    const points = hookPoints(game);
    // C3: weight pulls down, and the water drags the body back along the line.
    const away = Math.atan2(line.y - this.origin.y, line.x - this.origin.x);
    const pull = { x: Math.cos(away) * 0.55, y: 1 };
    // Two catches hang side by side, each turned away from the other.
    line.caught.forEach((fish, i) => {
      if (fish) show(fish, points[i].x, points[i].y, pull, points.length > 1 ? (i ? 1 : -1) : undefined);
    });
    for (const [id, sprite] of this.fish) {
      if (!alive.has(id)) {
        sprite.destroy();
        this.fish.delete(id);
      }
    }
    for (const [id, image] of this.things) {
      if (!alive.has(id)) {
        image.destroy();
        this.things.delete(id);
      }
    }
  }

  /** Y1: paddles along level; hooked, it hangs by the mouth and paddles harder. */
  private drawTurtle(fish: Fish, x: number, y: number, heading: 1 | -1, pull: Point | null) {
    let image = this.things.get(fish.id);
    if (!image) this.things.set(fish.id, (image = this.add.image(x, y, 'turtle0').setScale(1 / RES).setDepth(2.5)));
    const t = this.calm ? this.time_ * 0.5 : this.time_;
    const mouth = { x: TURTLE.mouth.x - TURTLE.width / 2, y: TURTLE.mouth.y - TURTLE.height / 2 };
    const at = pull ? hang({ x, y }, mouth, heading, pull, this.calm ? 0 : Math.sin(t * 5) * 0.1) : { x, y, rotation: Math.sin(t * 1.6 + fish.id) * 0.07 * heading };
    image
      .setTexture(frameOf(this, 'turtle', t * (pull ? 2.5 : 1) + fish.id))
      .setPosition(at.x, at.y)
      .setFlipX(heading < 0)
      .setRotation(at.rotation)
      .setDepth(pull ? 3.2 : 2.5)
      .setTint(this.deepTint(y));
    this.shadow(x, y, FISH.turtle.radius * 1.7);
  }

  private drawThing(fish: Fish, x: number, y: number, pull: Point | null) {
    let image = this.things.get(fish.id);
    if (!image) this.things.set(fish.id, (image = this.add.image(x, y, fish.kind).setScale(1 / RES).setDepth(2)));
    if (y > WATER_Y) this.shadow(x, y, FISH[fish.kind].radius * 1.6);
    image.setTint(this.deepTint(y));
    if (pull) {
      const { width, height, grip } = fish.kind === 'boot' ? BOOT : PEARL;
      const at = hang({ x, y }, { x: grip.x - width / 2, y: grip.y - height / 2 }, 1, pull, Math.sin(this.time_ * 5 + fish.id) * (this.calm ? 0.05 : 0.14));
      image.setPosition(at.x, at.y).setRotation(at.rotation).setDepth(3.2);
    } else image.setPosition(x, y).setRotation(fish.kind === 'boot' ? Math.sin(this.time_ * 1.4 + fish.id) * 0.14 : 0);
    // The pearl glints now and then.
    const glint = Math.max(0, Math.sin(this.time_ * 2.4 + fish.id)) ** 6;
    if (fish.kind === 'pearl' && glint > 0.05) {
      this.behind.lineStyle(2, 0xffffff, glint);
      this.behind.lineBetween(x - 20 * glint, y - 4, x + 20 * glint, y - 4).lineBetween(x, y - 4 - 20 * glint, x, y - 4 + 20 * glint);
      this.behind.fillStyle(0xfff6c8, glint * 0.3).fillCircle(x, y, 22);
    }
  }

  private drawRig(game: Game, seconds: number) {
    const { line } = game;
    const bob = Math.sin(this.time_ * 1.8) * (this.calm ? 0.6 : 2);
    const roll = Math.sin(this.time_ * 1.2) * (this.calm ? 0.008 : 0.03);
    const dip = this.dip.step(0, seconds);
    this.windUp = Math.max(0, this.windUp - seconds);
    for (const side of [this.boatBack, this.boat]) {
      side.setPosition(this.origin.x - 6, WATER_Y + bob + dip * 0.5).setRotation(roll + dip * 0.004);
      // Squash on a heavy landing.
      side.setScale((1 + dip * 0.006) / RES, (1 - dip * 0.006) / RES);
    }
    const jump = this.cheer > 0 ? Math.abs(Math.sin(this.cheer * 12)) * 7 : 0;
    const seat = WATER_Y - 6 + bob + dip * 0.5 - jump;
    this.fisher.setPosition(this.origin.x - 28, seat).setRotation(roll);

    // The rod tip is the line's start in the rules; the bend only nudges what is drawn.
    const holding = line.caught.some(Boolean);
    const load = holding ? (line.caught.some((f) => f?.kind === 'turtle') ? 1.5 : line.caught.some((f) => f?.kind === 'large') ? 1 : 0.5) : 0;
    // A wind-up: the rod draws back before it whips forward.
    const draw = this.windUp / 0.16;
    const bend = this.bend.step(load, seconds);
    const tip: Point = { x: this.origin.x + bend * 3 - draw * 26, y: this.origin.y - 40 + bend * 12 - draw * 6 };
    const hand: Point = { x: this.origin.x - 7 - draw * 5, y: seat - 18 - draw * 3 };
    const g = this.rig.clear();
    const shoulder: Point = { x: this.origin.x - 21, y: seat - 24 };
    const elbow: Point = { x: this.origin.x - 17 - draw * 4, y: seat - 11 };
    // Butt, cork grip, then the tapering blank with its line guides.
    const rod = lineCurve(hand, tip, -5 - bend * 5, 12);
    const butt: Point = { x: hand.x - 5, y: hand.y + 9 };
    tube(g, rod, 3.2, 1.3, [0x2a140a, 0x8a4a22, 0xf0b878]);
    tube(g, [butt, hand, rod[1]], 4, 3.4, [0x6b4522, 0xd2a468, 0xffe6b8]);
    for (const i of [4, 7, 10]) g.lineStyle(0.8, 0xdfe7ec).strokeCircle(rod[i].x + 1.4, rod[i].y + 0.6, 1.2);
    const reel: Point = { x: hand.x + 2.4, y: hand.y + 4.6 };
    g.fillStyle(0x1a2229).fillCircle(reel.x, reel.y, 4);
    g.fillStyle(0x8d9ba5).fillCircle(reel.x, reel.y, 3.1);
    g.fillStyle(0xe9f0f4).fillEllipse(reel.x - 0.9, reel.y - 1.2, 2.6, 1.6);
    const crank = this.time_ * (line.phase === 'returning' ? 16 : 0);
    g.lineStyle(1.2, 0x1a2229).lineBetween(reel.x, reel.y, reel.x + Math.cos(crank) * 4.6, reel.y + Math.sin(crank) * 4.6);
    g.fillStyle(0xc98a3a).fillCircle(reel.x + Math.cos(crank) * 4.6, reel.y + Math.sin(crank) * 4.6, 1.4);
    // A sleeved arm, bent at the elbow, with the hand round the grip.
    tube(g, [shoulder, { x: (shoulder.x + elbow.x) / 2 - 0.6, y: (shoulder.y + elbow.y) / 2 }, elbow, { x: (elbow.x + hand.x) / 2, y: (elbow.y + hand.y) / 2 + 0.8 }], 8, 6.4, [0x1a3a56, 0x3d6f96, 0x9cc8e6]);
    tube(g, [{ x: (elbow.x + hand.x) / 2 + 1, y: (elbow.y + hand.y) / 2 + 0.4 }, hand], 4.8, 5.4, [0x8e5636, 0xe8ae84, 0xffe0c4]);

    const end: Point = line.phase === 'ready' ? { x: tip.x, y: WATER_Y - 6 + Math.sin(this.time_ * 3) * 1.5 } : { x: line.x, y: line.y };
    const sag = line.phase === 'casting' ? 14 : line.phase === 'returning' && !holding ? 5 : 0;
    const twin = line.caught.length === 2;
    // C2: the hook lies along the pull, and the line is tied to its eye.
    const out = line.phase === 'casting' || line.phase === 'returning';
    const turn = !twin && out ? Math.atan2(tip.y - end.y, tip.x - end.x) - Math.atan2(EYE.y, EYE.x) : 0;
    const knot: Point = twin ? (line.phase === 'casting' ? end : { x: end.x, y: end.y + EYE.y }) : { x: end.x + EYE.x * Math.cos(turn) - EYE.y * Math.sin(turn), y: end.y + EYE.x * Math.sin(turn) + EYE.y * Math.cos(turn) };
    const path = lineCurve(tip, knot, sag, 16);
    // Carried by the current, a flying line bows the same way the hook went.
    if (line.phase === 'casting' && game.current) {
      const whole = drift(game, knot.y);
      path.forEach((p, i) => (p.x += drift(game, p.y) - whole * (i / 16)));
    }
    g.lineStyle(1.4, 0xf5fbff, 0.95).strokePoints(path.map((p) => new Phaser.Math.Vector2(p.x, p.y)));
    if (!twin) {
      this.hooks[1].setVisible(false);
      this.hooks[0].setVisible(true).setPosition(end.x, end.y).setRotation(turn).setFlipX(false);
    } else this.spinner(g, game, end, knot);
    // A held hook goes behind the catch, and only its point comes through.
    this.hooks.forEach((hook, i) => {
      const held = Boolean(line.caught[i]);
      hook.setDepth(held ? 3.1 : 6.5);
      this.barbs[i].setVisible(held).setPosition(hook.x, hook.y).setRotation(hook.rotation);
    });

    const f = this.front.clear();
    if (line.phase === 'tangled') {
      // X3: a spinning knot shows the wait after a sting.
      const spin = this.time_ * 9;
      for (let i = 0; i < 8; i++) {
        const a = spin + (i / 8) * Math.PI * 2;
        f.fillStyle(0xff9be6, i / 8).fillCircle(this.origin.x + Math.cos(a) * 14, WATER_Y + 26 + Math.sin(a) * 14, 3);
      }
    }
    // Bubbles trail a flying hook.
    if (line.phase === 'casting' && line.y > WATER_Y && seconds && Math.random() < 0.6) {
      this.particles.push({ x: line.x, y: line.y, vx: (Math.random() - 0.5) * 20, vy: -20 - Math.random() * 30, age: 0, life: 0.5, size: 1 + Math.random() * 2, colour: 0xdffaff, gravity: -30 });
    }
    if (line.phase === 'ready' && game.status === 'playing') {
      const to = guideEnd(game.aim, this.origin);
      for (let i = 2; i <= 9; i++) {
        const k = (i + (this.time_ * 2) % 1) / 10;
        f.fillStyle(0xffffff, 0.95 - k * 0.7);
        f.fillCircle(this.origin.x + (to.x - this.origin.x) * k, this.origin.y + (to.y - this.origin.y) * k, 3.2 - k * 1.4);
      }
    }
  }

  /** T1: two hooks on arms from a swivel: circling on the way out, level on the way back and at rest. */
  private spinner(g: Phaser.GameObjects.Graphics, game: Game, end: Point, centre: Point) {
    const { line } = game;
    const out = line.phase === 'casting';
    const resting = line.phase === 'ready' || line.phase === 'tangled';
    const points = resting ? [{ x: end.x - TWIN.apart, y: end.y }, { x: end.x + TWIN.apart, y: end.y }] : hookPoints(game);
    this.hooks.forEach((hook, i) => {
      const tip = points[i];
      const flip = i === 1 && !line.caught[i];
      // The arm meets the hook at its eye, but for the turning hooks, which lie along it.
      const to = out ? tip : { x: tip.x + EYE.x * (flip ? -1 : 1), y: tip.y + EYE.y };
      const angle = Math.atan2(tip.y - centre.y, tip.x - centre.x);
      // A short, faint trail shows which way they turn.
      if (out) {
        for (let k = 0; k < 4; k++) {
          g.lineStyle(2.5 - k * 0.5, 0xbff4ff, 0.35 - k * 0.08);
          g.beginPath();
          g.arc(centre.x, centre.y, TWIN.radius, angle - (k + 1) * 0.22, angle - k * 0.22);
          g.strokePath();
        }
      }
      g.lineStyle(3, 0x1b2228, 0.85).lineBetween(centre.x, centre.y, to.x, to.y);
      g.lineStyle(1.6, 0xdfe7ec, 1).lineBetween(centre.x, centre.y, to.x, to.y);
      hook
        .setVisible(true)
        .setPosition(tip.x, tip.y)
        .setRotation(out ? angle - Math.PI / 2 : 0)
        .setScale(1 / RES)
        .setFlipX(flip);
    });
    g.fillStyle(0x4a300a).fillCircle(centre.x, centre.y, 4.8);
    g.fillStyle(0xc98a1e).fillCircle(centre.x, centre.y, 3.9);
    g.fillStyle(0xffd66a).fillCircle(centre.x - 0.5, centre.y - 0.7, 2.7);
    g.fillStyle(0xffffff).fillCircle(centre.x - 1.2, centre.y - 1.6, 1);
  }

  private drawParticles(seconds: number) {
    // Drawn on the front layer, which drawRig has just cleared.
    this.particles = this.particles.filter((p) => (p.age += seconds) < p.life);
    for (const p of this.particles) {
      const k = p.age / p.life;
      p.vy += p.gravity * seconds;
      p.x += p.vx * seconds;
      p.y += p.vy * seconds;
      if (p.ring) this.front.lineStyle(2.5, p.colour, 1 - k).strokeEllipse(p.x, p.y, p.size * 2 * k + 6, (p.size * 2 * k + 6) * (p.y <= WATER_Y ? 0.3 : 1));
      else this.front.fillStyle(p.colour, 1 - k).fillCircle(p.x, p.y, p.size);
    }
  }
}

export function startRenderer(stage: HTMLElement, session: Session, audio: Audio) {
  // One canvas pixel per screen pixel, up to twice the page's.
  const size = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    return { width: Math.round(stage.clientWidth * ratio), height: Math.round(stage.clientHeight * ratio) };
  };
  let game: Phaser.Game | undefined;
  const observer = new ResizeObserver(() => {
    const { width, height } = size();
    if (width && height && game?.isBooted) game.scale.resize(width, height);
  });
  const closed = new AbortController();
  const ready = prepareArt(session.game, closed.signal).then((art) => {
    if (closed.signal.aborted) return;
    game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: stage,
      ...size(),
      banner: false,
      audio: { noAudio: true },
      scale: { mode: Phaser.Scale.NONE },
      scene: new ExpeditionScene(session, stage, audio, art),
    });
    observer.observe(stage);
  });
  const stop = () => {
    closed.abort();
    delete stage.dataset.ready;
    observer.disconnect();
    game?.destroy(true);
  };
  return { ready, stop };
}
